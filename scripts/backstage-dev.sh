#!/usr/bin/env bash
# Package start for the platform-bots dev apps.
# When the local cluster has been brought up, source its gitignored env file
# and add the cluster config. Without that file the dev app stays as it is.
set -euo pipefail

ROOT=$(cd "$(dirname "$0")/.." && pwd)
ENV_FILE="$ROOT/.dev-cluster/backstage.env"
CLI="$ROOT/node_modules/.bin/backstage-cli"
[[ -x "$CLI" ]] || {
  printf 'backstage-cli is missing. Run yarn install from the repo root.\n' >&2
  exit 1
}

args=(--config "$ROOT/app-config.yaml")
if [[ -f "$ENV_FILE" ]]; then
  set -a
  # shellcheck disable=SC1090
  source "$ENV_FILE"
  set +a
  args+=(--config "$ROOT/app-config.cluster.yaml")
fi

if [[ "$PWD" == "$ROOT/plugins/platform-bots-backend" ]]; then
  if command -v mkdocs >/dev/null; then
    if output=$(bash "$ROOT/scripts/build-techdocs.sh" 2>&1); then
      printf '%s\n' "$output"
    elif [[ "$output" == *'The "techdocs-core" plugin is not installed'* && -z "${CI:-}" ]]; then
      echo 'Install mkdocs-techdocs-core to rebuild TechDocs. Serving existing documents.' >&2
    else
      printf '%s\n' "$output" >&2
      exit 1
    fi
  else
    echo "TechDocs requires mkdocs-techdocs-core. Serving only previously built documentation." >&2
  fi
  if [[ "${DEVEX_PUBLIC_GITHUB:-}" == "1" ]]; then
    args+=(--config "$ROOT/app-config.github.yaml")
  elif [[ -f "$ROOT/app-config.local.yaml" ]]; then
    args+=(--config "$ROOT/app-config.local.yaml")
  fi
fi

exec "$CLI" package start "${args[@]}"
