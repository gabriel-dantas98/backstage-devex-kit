#!/usr/bin/env bash
# One-command local k3d cluster with kagent for the Platform Bots dev app.
# State (kubeconfig, token, binaries) stays in .dev-cluster/ and is gitignored.
#
#   yarn dev:cluster up
#   yarn dev:cluster status
#   yarn dev:cluster down
#
# OPENAI_API_KEY, when set, is passed to `kagent install` and stored only as a
# Kubernetes Secret. When it is unset, a placeholder is used so the pods start.
# Model calls fail until a real key is exported and `up` is run again.
set -euo pipefail

ROOT=$(cd "$(dirname "$0")/.." && pwd)
# shellcheck disable=SC1091
source "$ROOT/dev/k8s/versions.env"

CLUSTER_NAME=devex
STATE="$ROOT/.dev-cluster"
BIN="$STATE/bin"
KUBECONFIG_PATH="$STATE/kubeconfig"
ENV_FILE="$STATE/backstage.env"
KEY_MODE_FILE="$STATE/key-mode"
PLACEHOLDER_KEY="sk-devex-local-placeholder"
CONTROLLER_LOCAL_PORT=8083
UI_LOCAL_PORT=8082

export PATH="$BIN:$PATH"
export KUBECONFIG="$KUBECONFIG_PATH"

log() { printf '%s\n' "$*" >&2; }
die() { printf 'dev-cluster: %s\n' "$*" >&2; exit 1; }

os_name() {
  case "$(uname -s)" in
    Linux) printf 'linux' ;;
    Darwin) printf 'darwin' ;;
    *) die "unsupported OS $(uname -s)" ;;
  esac
}

cpu_arch() {
  case "$(uname -m)" in
    x86_64) printf 'amd64' ;;
    aarch64 | arm64) printf 'arm64' ;;
    *) die "unsupported architecture $(uname -m)" ;;
  esac
}

sha_for() {
  local name=$1 os=$2 arch=$3 var value
  var="$(printf '%s_SHA_%s_%s' "$name" "$os" "$arch" | tr '[:lower:]' '[:upper:]')"
  value="${!var-}"
  [[ -n "$value" ]] || die "no checksum for ${name} ${os}/${arch}"
  printf '%s' "$value"
}

b64d() {
  if printf 'YQ==' | base64 -d >/dev/null 2>&1; then
    base64 -d
  else
    base64 -D
  fi
}

sha256_check() {
  local file=$1 sha=$2
  if command -v sha256sum >/dev/null 2>&1; then
    echo "${sha}  ${file}" | sha256sum -c --status
  else
    echo "${sha}  ${file}" | shasum -a 256 -c --status
  fi
}

download_verified() {
  local url=$1 dest=$2 sha=$3
  if [[ -f "$dest" ]] && sha256_check "$dest" "$sha"; then
    return 0
  fi
  rm -f "$dest"
  curl -fsSL "$url" -o "${dest}.partial"
  sha256_check "${dest}.partial" "$sha" || die "checksum mismatch for $url"
  mv "${dest}.partial" "$dest"
}

require_docker() {
  command -v docker >/dev/null 2>&1 || die "docker is required"
  docker info >/dev/null 2>&1 || die "docker daemon is not running"
  command -v python3 >/dev/null 2>&1 || die "python3 is required"
  command -v curl >/dev/null 2>&1 || die "curl is required"
}

install_tools() {
  local os arch
  os=$(os_name)
  arch=$(cpu_arch)
  mkdir -p "$BIN" "$STATE"
  chmod 700 "$STATE"

  local k3d_sha kubectl_sha helm_sha kagent_sha
  k3d_sha=$(sha_for k3d "$os" "$arch")
  kubectl_sha=$(sha_for kubectl "$os" "$arch")
  helm_sha=$(sha_for helm "$os" "$arch")
  kagent_sha=$(sha_for kagent "$os" "$arch")

  download_verified \
    "https://github.com/k3d-io/k3d/releases/download/${K3D_VERSION}/k3d-${os}-${arch}" \
    "$BIN/k3d" "$k3d_sha"
  chmod 755 "$BIN/k3d"

  download_verified \
    "https://dl.k8s.io/release/${KUBECTL_VERSION}/bin/${os}/${arch}/kubectl" \
    "$BIN/kubectl" "$kubectl_sha"
  chmod 755 "$BIN/kubectl"

  local helm_tar="$STATE/helm.tgz" helm_dir
  download_verified \
    "https://get.helm.sh/helm-${HELM_VERSION}-${os}-${arch}.tar.gz" \
    "$helm_tar" "$helm_sha"
  helm_dir=$(mktemp -d)
  tar -xzf "$helm_tar" -C "$helm_dir"
  install -m 0755 "$helm_dir/${os}-${arch}/helm" "$BIN/helm"
  rm -rf "$helm_dir"

  download_verified \
    "https://github.com/kagent-dev/kagent/releases/download/${KAGENT_VERSION}/kagent-${os}-${arch}" \
    "$BIN/kagent" "$kagent_sha"
  chmod 755 "$BIN/kagent"

  "$BIN/k3d" version
  "$BIN/kubectl" version --client=true
  "$BIN/helm" version
  "$BIN/kagent" version --client
}

cluster_exists() {
  local json
  json=$("$BIN/k3d" cluster list -o json 2>/dev/null || printf '[]')
  CLUSTER_NAME="$CLUSTER_NAME" python3 -c '
import json, os, sys
raw = sys.stdin.read().strip() or "[]"
data = json.loads(raw)
if data is None:
    data = []
name = os.environ["CLUSTER_NAME"]
sys.exit(0 if any(isinstance(c, dict) and c.get("name") == name for c in data) else 1)
' <<<"$json"
}

k3s_image() {
  local arch digest
  arch=$(cpu_arch)
  if [[ "$arch" == "amd64" ]]; then
    digest=$K3S_DIGEST_AMD64
  else
    digest=$K3S_DIGEST_ARM64
  fi
  printf 'rancher/k3s:%s@%s' "$K3S_TAG" "$digest"
}

expected_kubelet() {
  # rancher tag v1.37.3-k3s1 reports as v1.37.3+k3s1
  printf '%s' "${K3S_TAG/-k3s/+k3s}"
}

write_kubeconfig() {
  umask 077
  "$BIN/k3d" kubeconfig get "$CLUSTER_NAME" >"$KUBECONFIG_PATH"
  chmod 600 "$KUBECONFIG_PATH"
  python3 - "$KUBECONFIG_PATH" <<'PY'
import pathlib, sys
path = pathlib.Path(sys.argv[1])
path.write_text(path.read_text().replace("https://0.0.0.0:", "https://127.0.0.1:"))
PY
}

# Some hosts keep an iptables-legacy FORWARD DROP beside Docker's nftables
# rules. Bridge traffic for the k3d network is then dropped even though nft
# accepts it. The rules we add are recorded in .dev-cluster/iptables.record
# and removed by down. Each up/down cycle uses a new bridge name, so leaving
# the rules behind accumulates them.
IPTABLES_RECORD="$STATE/iptables.record"

legacy_ipt() {
  command -v iptables-legacy >/dev/null 2>&1 || return 1
  if [[ "$(id -u)" -eq 0 ]]; then
    iptables-legacy "$@"
  elif command -v sudo >/dev/null 2>&1 && sudo -n true 2>/dev/null; then
    sudo -n iptables-legacy "$@"
  else
    return 1
  fi
}

# Drop every copy of one rule. -D fails once the rule is gone.
delete_legacy_rule() {
  while legacy_ipt "$@" 2>/dev/null; do
    :
  done
  return 0
}

remove_legacy_iptables() {
  [[ -f "$IPTABLES_RECORD" ]] || return 0
  local bridge="" cidr="" key value
  while IFS='=' read -r key value; do
    case "$key" in
      bridge) bridge=$value ;;
      cidr) cidr=$value ;;
    esac
  done <"$IPTABLES_RECORD"
  if [[ -n "$bridge" ]]; then
    delete_legacy_rule -D FORWARD -i "$bridge" -j ACCEPT
    delete_legacy_rule -D FORWARD -o "$bridge" -j ACCEPT
  fi
  if [[ -n "$bridge" && -n "$cidr" ]]; then
    delete_legacy_rule -t nat -D POSTROUTING -s "$cidr" '!' -o "$bridge" -j MASQUERADE
  fi
  rm -f "$IPTABLES_RECORD"
  log "removed iptables-legacy rules for ${bridge:-unknown}"
}

ensure_forward() {
  local where=$1 bridge=$2
  if legacy_ipt -C FORWARD "$where" "$bridge" -j ACCEPT; then
    return 0
  fi
  legacy_ipt -I FORWARD 1 "$where" "$bridge" -j ACCEPT
}

fix_legacy_iptables() {
  command -v iptables-legacy >/dev/null 2>&1 || return 0
  local id bridge cidr recorded=""
  id=$(docker network inspect "k3d-${CLUSTER_NAME}" -f '{{.Id}}' 2>/dev/null || true)
  [[ -n "$id" ]] || return 0
  bridge="br-${id:0:12}"
  [[ -d "/sys/class/net/${bridge}" ]] || return 0
  legacy_ipt -S FORWARD 2>/dev/null | grep -q '^-P FORWARD DROP' || return 0
  cidr=$(docker network inspect "k3d-${CLUSTER_NAME}" -f '{{(index .IPAM.Config 0).Subnet}}')
  [[ -n "$cidr" ]] || die "k3d network has no subnet"
  if [[ -f "$IPTABLES_RECORD" ]]; then
    recorded=$(awk -F= '$1=="bridge"{print $2}' "$IPTABLES_RECORD")
    if [[ "$recorded" != "$bridge" ]]; then
      remove_legacy_iptables
    fi
  fi
  umask 077
  printf 'bridge=%s\ncidr=%s\n' "$bridge" "$cidr" >"$IPTABLES_RECORD"
  ensure_forward -i "$bridge"
  ensure_forward -o "$bridge"
  if ! legacy_ipt -t nat -C POSTROUTING -s "$cidr" '!' -o "$bridge" -j MASQUERADE; then
    legacy_ipt -t nat -A POSTROUTING -s "$cidr" '!' -o "$bridge" -j MASQUERADE
  fi
  log "iptables-legacy allows ${bridge} (${cidr})"
}

create_cluster() {
  local image
  image=$(k3s_image)
  if cluster_exists; then
    log "k3d cluster ${CLUSTER_NAME} already exists"
    write_kubeconfig
    local current expected
    current=$(kubectl get nodes -o jsonpath='{.items[0].status.nodeInfo.kubeletVersion}')
    expected=$(expected_kubelet)
    [[ "$current" == "$expected" ]] || die "cluster kubelet is ${current}, pin is ${expected}. Run: yarn dev:cluster down && yarn dev:cluster up"
    return 0
  fi
  log "creating k3d cluster ${CLUSTER_NAME} (${image})"
  "$BIN/k3d" cluster create "$CLUSTER_NAME" \
    --image "$image" \
    --servers 1 \
    --agents 0 \
    --kubeconfig-update-default=false \
    --kubeconfig-switch-context=false \
    --k3s-arg "--disable=traefik@server:0" \
    --k3s-arg "--disable=servicelb@server:0" \
    --k3s-arg "--flannel-backend=host-gw@server:0" \
    --k3s-arg "--kube-proxy-arg=proxy-mode=nftables@server:0" \
    --wait
  write_kubeconfig
}

wait_nodes() {
  kubectl wait --for=condition=Ready node --all --timeout=180s
}

require_cert_apis() {
  local missing=0
  for name in podcertificaterequests clustertrustbundles; do
    if ! kubectl api-resources --api-group=certificates.k8s.io -o name | grep -qx "${name}.certificates.k8s.io"; then
      printf 'missing certificates.k8s.io resource %s\n' "$name" >&2
      missing=1
    fi
  done
  [[ "$missing" -eq 0 ]] || die "k3s ${K3S_TAG} did not serve the Kubernetes 1.37 certificate APIs kagent needs"
}

verify_chart_digest() {
  local repo=$1 version=$2 expect=$3 got
  got=$("$BIN/helm" show chart "$repo" --version "$version" 2>&1 | awk '/^Digest: /{print $2; exit}')
  [[ -n "$got" ]] || die "helm did not report a digest for ${repo} ${version}"
  [[ "$got" == "$expect" ]] || die "${repo} ${version} is ${got}, pin is ${expect}"
  log "chart ${repo##*/} ${version} ${got}"
}

# versions.env is the only pin list. kagent install reads a yaml file and does
# not expand the shell, so render that file here. `helm --version` is a semver
# constraint, so the chart digest is checked rather than passed as the version.
render_kagent_config() {
  local dir="$STATE/kagent"
  mkdir -p "$dir"
  cp "$ROOT/dev/k8s/kagent/substrate-values.yaml" "$dir/substrate-values.yaml"
  cat >"$dir/kagent-values.yaml" <<EOF
substrateWorkerPool:
  create: true
  workerImage: ${WORKER_IMAGE}
EOF
  cat >"$dir/kagent-install-config.yaml" <<EOF
install:
  defaultModelProvider: OpenAI
  bundledPostgresImage: ${POSTGRES_IMAGE}
  kagent:
    repository: oci://ghcr.io/kagent-dev/kagent/helm/
    version: "${KAGENT_CHART_VERSION}"
    valuesFiles:
      - kagent-values.yaml
  substrate:
    repository: oci://ghcr.io/kagent-dev/substrate/helm/
    version: "${SUBSTRATE_CHART_VERSION}"
    valuesFiles:
      - substrate-values.yaml
  podCertificate:
    repository: oci://ghcr.io/kagent-dev/substrate/helm/
    version: "${SUBSTRATE_CHART_VERSION}"
  atelet:
    repository: oci://ghcr.io/kagent-dev/substrate/helm/
    version: "${SUBSTRATE_CHART_VERSION}"
EOF
  verify_chart_digest "oci://ghcr.io/kagent-dev/kagent/helm/kagent" \
    "$KAGENT_CHART_VERSION" "$KAGENT_CHART_DIGEST"
  verify_chart_digest "oci://ghcr.io/kagent-dev/kagent/helm/kagent-crds" \
    "$KAGENT_CHART_VERSION" "$KAGENT_CRDS_DIGEST"
  verify_chart_digest "oci://ghcr.io/kagent-dev/substrate/helm/substrate" \
    "$SUBSTRATE_CHART_VERSION" "$SUBSTRATE_CHART_DIGEST"
  verify_chart_digest "oci://ghcr.io/kagent-dev/substrate/helm/substrate-crds" \
    "$SUBSTRATE_CHART_VERSION" "$SUBSTRATE_CRDS_DIGEST"
  verify_chart_digest "oci://ghcr.io/kagent-dev/substrate/helm/substrate-atelet" \
    "$SUBSTRATE_CHART_VERSION" "$SUBSTRATE_ATELET_DIGEST"
  verify_chart_digest "oci://ghcr.io/kagent-dev/substrate/helm/substrate-podcert" \
    "$SUBSTRATE_CHART_VERSION" "$SUBSTRATE_PODCERT_DIGEST"
  printf '%s\n' "$dir/kagent-install-config.yaml"
}

install_kagent() {
  local mode config attempt
  if [[ -z "${OPENAI_API_KEY:-}" ]]; then
    export OPENAI_API_KEY="$PLACEHOLDER_KEY"
    mode=placeholder
    log "OPENAI_API_KEY is unset. Using a placeholder so pods can start. Model calls fail until you export a real key and rerun yarn dev:cluster up."
  else
    mode=environment
    log "OPENAI_API_KEY is set. kagent will store it in a Secret. It is not written to the repo."
  fi
  printf '%s\n' "$mode" >"$KEY_MODE_FILE"
  chmod 600 "$KEY_MODE_FILE"
  config=$(render_kagent_config)
  for attempt in 1 2; do
    if "$BIN/kagent" --config "$config" install; then
      return 0
    fi
    [[ "$attempt" -eq 1 ]] || die "kagent install failed"
    log "kagent install failed; retrying once (chart wait is 5m and image pulls often use it up)"
  done
}

wait_namespace() {
  local ns=$1 timeout_s=$2 start now not_ready count
  start=$(date +%s)
  while true; do
    if kubectl get ns "$ns" >/dev/null 2>&1; then
      not_ready=$(kubectl get pods -n "$ns" --no-headers 2>/dev/null | awk '
        $3 == "Completed" || $3 == "Succeeded" { next }
        {
          split($2, ready, "/")
          if ($3 != "Running" || ready[1] != ready[2]) print
        }
      ' || true)
      count=$(kubectl get pods -n "$ns" --no-headers 2>/dev/null | wc -l | tr -d ' ')
      if [[ "${count}" -gt 0 && -z "$not_ready" ]]; then
        return 0
      fi
    fi
    now=$(date +%s)
    if ((now - start > timeout_s)); then
      kubectl get pods -n "$ns" -o wide >&2 || true
      die "timed out waiting for pods in ${ns}"
    fi
    sleep 5
  done
}

apply_access() {
  kubectl apply -f "$ROOT/dev/k8s/backstage/access.yaml"
  local token
  for _ in $(seq 1 60); do
    token=$(kubectl get secret backstage-token -n backstage -o jsonpath='{.data.token}' 2>/dev/null || true)
    if [[ -n "$token" ]]; then
      return 0
    fi
    sleep 1
  done
  die "service account token was not issued"
}

write_env() {
  local server token ca
  server=$(kubectl config view --minify -o jsonpath='{.clusters[0].cluster.server}')
  server=${server/0.0.0.0/127.0.0.1}
  token=$(kubectl get secret backstage-token -n backstage -o jsonpath='{.data.token}' | b64d)
  # ca.crt is one key. jsonpath splits on '.', so escape the dot.
  ca=$(kubectl get secret backstage-token -n backstage -o jsonpath='{.data.ca\.crt}')
  [[ -n "$server" && -n "$token" && -n "$ca" ]] || die "incomplete cluster credentials"
  umask 077
  ENV_FILE="$ENV_FILE" SERVER="$server" TOKEN="$token" CA="$ca" CATALOG="$ROOT/dev/k8s/catalog/kagent.yaml" python3 <<'PY'
import os, pathlib, shlex
path = pathlib.Path(os.environ["ENV_FILE"])
lines = [
    f"K8S_CLUSTER_URL={shlex.quote(os.environ['SERVER'])}",
    f"K8S_SERVICE_ACCOUNT_TOKEN={shlex.quote(os.environ['TOKEN'])}",
    f"K8S_CA_DATA={shlex.quote(os.environ['CA'])}",
    f"KAGENT_CATALOG_PATH={shlex.quote(os.environ['CATALOG'])}",
]
path.write_text("\n".join(lines) + "\n")
os.chmod(path, 0o600)
PY
  # The python process inherited the token. Drop it from this shell's exported copy used later only via the file.
  unset TOKEN
}

load_backstage_env() {
  local file=$1
  [[ -f "$file" ]] || die "missing ${file}"
  eval "$(
    python3 - "$file" <<'PY'
import pathlib, shlex, sys

for line in pathlib.Path(sys.argv[1]).read_text().splitlines():
    if not line or line.startswith("#") or "=" not in line:
        continue
    key, raw = line.split("=", 1)
    if not key.isidentifier() or not key.isupper():
        raise SystemExit(f"refusing key {key}")
    print(f"export {key}={shlex.quote(shlex.split(raw)[0])}")
PY
  )"
}

prove_access() {
  load_backstage_env "$ENV_FILE"
  local ca_file="$STATE/ca.crt" code
  printf '%s' "$K8S_CA_DATA" | b64d >"$ca_file"
  chmod 600 "$ca_file"
  code=$(curl -sS -o /dev/null -w '%{http_code}' \
    --cacert "$ca_file" \
    -H "Authorization: Bearer ${K8S_SERVICE_ACCOUNT_TOKEN}" \
    -H 'Accept: application/json' \
    "${K8S_CLUSTER_URL}/apis/apps/v1/namespaces/kagent/deployments/kagent-controller")
  [[ "$code" == "200" ]] || die "Developer hub cannot read kagent-controller (HTTP $code)"
  code=$(curl -sS -o "$STATE/pods.json" -w '%{http_code}' \
    --cacert "$ca_file" \
    -H "Authorization: Bearer ${K8S_SERVICE_ACCOUNT_TOKEN}" \
    -H 'Accept: application/json' \
    "${K8S_CLUSTER_URL}/api/v1/namespaces/kagent/pods")
  [[ "$code" == "200" ]] || die "Backstage service account cannot list kagent pods (HTTP ${code})"
  code=$(curl -sS -o "$STATE/harnesses.json" -w '%{http_code}' \
    --cacert "$ca_file" \
    -H "Authorization: Bearer ${K8S_SERVICE_ACCOUNT_TOKEN}" \
    -H 'Accept: application/json' \
    "${K8S_CLUSTER_URL}/apis/api.kagent.dev/v1alpha3/namespaces/kagent/harnesses")
  [[ "$code" == "200" ]] || die "Backstage service account cannot list harnesses (HTTP ${code})"
  python3 - "$STATE/pods.json" "$STATE/harnesses.json" <<'PY'
import json, sys
pods = json.load(open(sys.argv[1])).get("items", [])
harnesses = json.load(open(sys.argv[2])).get("items", [])
ready = 0
for pod in pods:
    statuses = (pod.get("status") or {}).get("containerStatuses") or []
    if statuses and all(item.get("ready") for item in statuses):
        ready += 1
names = [item.get("metadata", {}).get("name", "?") for item in harnesses]
print(f"kagent pods ready {ready}/{len(pods)}")
print("harnesses: " + (", ".join(names) if names else "(none)"))
if not names:
    raise SystemExit("kagent install did not create a harness")
PY
  rm -f "$STATE/pods.json" "$STATE/harnesses.json"
  unset K8S_SERVICE_ACCOUNT_TOKEN K8S_CA_DATA
}

stop_pid() {
  local pidfile=$1
  if [[ -f "$pidfile" ]]; then
    local pid
    pid=$(cat "$pidfile")
    if [[ -n "$pid" ]] && kill -0 "$pid" 2>/dev/null; then
      kill "$pid" 2>/dev/null || true
      wait "$pid" 2>/dev/null || true
    fi
    rm -f "$pidfile"
  fi
}

port_open() {
  local port=$1
  python3 -c 'import socket,sys; s=socket.socket(); s.settimeout(0.2); rc=s.connect_ex(("127.0.0.1", int(sys.argv[1]))); s.close(); sys.exit(0 if rc==0 else 1)' "$port"
}

ensure_port_forward() {
  local name=$1 ns=$2 svc=$3 local_port=$4 remote_port=$5
  local pidfile="$STATE/${name}.pid"
  if [[ -f "$pidfile" ]] && kill -0 "$(cat "$pidfile")" 2>/dev/null && port_open "$local_port"; then
    log "${name} already forwarded on 127.0.0.1:${local_port}"
    return 0
  fi
  stop_pid "$pidfile"
  if port_open "$local_port"; then
    die "127.0.0.1:${local_port} is in use"
  fi
  kubectl -n "$ns" port-forward --address 127.0.0.1 "svc/${svc}" "${local_port}:${remote_port}" \
    >"$STATE/${name}.log" 2>&1 &
  echo $! >"$pidfile"
  for _ in $(seq 1 25); do
    if port_open "$local_port"; then
      log "${name} forwarded to 127.0.0.1:${local_port}"
      return 0
    fi
    if ! kill -0 "$(cat "$pidfile")" 2>/dev/null; then
      cat "$STATE/${name}.log" >&2 || true
      die "port-forward ${name} exited"
    fi
    sleep 0.2
  done
  die "port-forward ${name} did not open ${local_port}"
}

cmd_status() {
  [[ -f "$KUBECONFIG_PATH" ]] || die "no cluster yet. Run: yarn dev:cluster up"
  log "kubelet $(kubectl get nodes -o jsonpath='{.items[0].status.nodeInfo.kubeletVersion}') (pin $(expected_kubelet))"
  if [[ -f "$KEY_MODE_FILE" ]]; then
    log "model key: $(cat "$KEY_MODE_FILE")"
  fi
  kubectl get nodes
  kubectl get pods -n kagent -o wide
  kubectl get pods -n ate-system -o wide
  kubectl get harnesses.api.kagent.dev -n kagent
  kubectl get agents.api.kagent.dev -A
  kubectl rollout status deployment/kagent-controller -n kagent --timeout=30s
}

cmd_up() {
  require_docker
  install_tools
  create_cluster
  fix_legacy_iptables
  wait_nodes
  require_cert_apis
  install_kagent
  wait_namespace kagent 180
  wait_namespace ate-system 180
  wait_namespace podcertificate-controller-system 180
  kubectl rollout status deployment/kagent-controller -n kagent --timeout=180s
  apply_access
  write_env
  prove_access
  ensure_port_forward kagent-controller kagent kagent-controller "$CONTROLLER_LOCAL_PORT" 8083
  ensure_port_forward kagent-ui kagent kagent-ui "$UI_LOCAL_PORT" 8080
  log "cluster is up. kubeconfig: ${KUBECONFIG_PATH}"
  log "controller http://127.0.0.1:${CONTROLLER_LOCAL_PORT}  ui http://127.0.0.1:${UI_LOCAL_PORT}"
  log "next: yarn start-backend && yarn start:bots  (loads app-config.cluster.yaml)"
  cmd_status
}

cmd_down() {
  stop_pid "$STATE/kagent-controller.pid"
  stop_pid "$STATE/kagent-ui.pid"
  remove_legacy_iptables
  if [[ -x "$BIN/k3d" ]] && docker info >/dev/null 2>&1; then
    if cluster_exists; then
      "$BIN/k3d" cluster delete "$CLUSTER_NAME"
    else
      log "k3d cluster ${CLUSTER_NAME} is already gone"
    fi
  elif [[ -f "$KUBECONFIG_PATH" ]]; then
    die "docker is not running, so the k3d cluster could not be deleted"
  fi
  rm -f "$KUBECONFIG_PATH" "$ENV_FILE" "$KEY_MODE_FILE" "$STATE/ca.crt" \
    "$STATE/kagent-controller.log" "$STATE/kagent-ui.log" \
    "$STATE/kagent-controller.pid" "$STATE/kagent-ui.pid"
  log "local kubeconfig and token removed"
}

usage() {
  cat <<EOF
Usage: yarn dev:cluster <up|down|status>

  up      create the pinned k3d cluster and install kagent (idempotent)
  down    delete the cluster and the local kubeconfig/token
  status  show nodes, kagent pods, harnesses, and agents

Pins: dev/k8s/versions.env
EOF
}

main() {
  case "${1:-}" in
    up) cmd_up ;;
    down) cmd_down ;;
    status) cmd_status ;;
    *)
      usage
      exit 2
      ;;
  esac
}

main "$@"
