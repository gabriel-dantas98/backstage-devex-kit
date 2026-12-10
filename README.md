# backstage-devex-kit

Plugin pack **for Backstage**. Not affiliated with or endorsed by the Backstage project or the Linux Foundation.

| package                                                               | role                                                                                                                               |
| --------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------- |
| `@devex-kit/backstage-plugin-ui-kit`                                  | UI blocks on top of `@backstage/ui` (CI/CD table, homepage widgets); also distributed as a shadcn-style registry (`registry.json`) |
| `@devex-kit/backstage-plugin-platform-bots` (+ `-backend`, `-common`) | Platform Bots workspace: sidebar, chat, activity stream, bot info. Dev data is in-memory.                                          |

## Develop

```bash
yarn install
yarn dev          # ui-kit dev app on :3000 and platform-bots backend on :7007
yarn start:bots   # platform-bots frontend dev app (needs yarn start-backend)
yarn verify       # lint, prettier, tsc, build, unit tests, registry:build (no watch)
yarn test         # unit tests, one shot; yarn test:watch for Jest watch
yarn test:e2e     # Playwright
yarn registry:build && npx shadcn@latest add ./public/r/cicd-table.json   # see docs/registry.md
yarn dev:cluster up     # local k3d + kagent. Docker required. See below.
yarn dev:cluster down
```

Requires Node 24.15+ (Backstage create-app requirement as of 1.57) and Yarn 4 (vendored in `.yarn/releases`).
`yarn test` does not enter watch mode; use `yarn test:watch` locally if you want that.
Releases use changesets: `yarn changeset`. Publishing is manual (`.github/workflows/release.yml`) and needs an owner OK.
Cloud agents: see `AGENTS.md`.

## Local Kubernetes (k3d + kagent)

`yarn dev:cluster up` downloads pinned binaries into `.dev-cluster/bin` (gitignored), creates a one-node k3d cluster, and installs kagent. `yarn dev:cluster status` prints pods, harnesses, and agents. `yarn dev:cluster down` deletes the cluster and the local kubeconfig.

Pins live only in `dev/k8s/versions.env`: k3d v5.9.0, k3s `v1.37.3-k3s1` by digest (Kubernetes 1.37, required for `PodCertificateRequest`), kubectl v1.37.3, Helm v3.22.2, kagent CLI and chart 1.0.1, Agent Substrate charts 1.0.0. The script renders the kagent CLI config from that file. The worker image and the bundled Postgres image are digest-pinned. Chart OCI digests are checked with `helm show chart` before install. `kagent install` forwards the chart version to `helm --version`, which accepts a semver and rejects a digest, so the digest cannot be the version string itself. The command is idempotent. A second `up` upgrades in place. If the kubelet does not match the pin, it stops and tells you to run `down` first. `down` also removes the iptables-legacy bridge rules `up` added.

Docker must be running. `python3` and `curl` too. Flannel uses `host-gw` because this is one node and some kernels ship without `CONFIG_VXLAN`. kube-proxy uses nftables mode so service rules do not need the `xt_statistic` match, which those kernels also omit. If the host still has an iptables-legacy `FORWARD DROP` next to Docker's nftables rules, the script opens the k3d bridge there. `OPENAI_API_KEY` is read from the environment and stored only in a Kubernetes Secret. If it is unset, install uses a placeholder so the control plane still starts; model calls fail until you export a real key and run `up` again. Do not commit `.dev-cluster/` (kubeconfig and the Backstage token) or the key.

After `up`:

```bash
yarn start-backend   # loads app-config.cluster.yaml
yarn start:bots      # /platform-bots shows the kagent status line
```

The Kubernetes plugin uses cluster `dev` (the same name as `PlatformBot.placement.cluster`) with a read-only service account. Catalog entity `component:default/kagent` is the kagent namespace. `GET /api/platform-bots/kagent` lists Agents and Harnesses in `kagent` and `platform-bots`. Port-forwards: controller [http://127.0.0.1:8083](http://127.0.0.1:8083), UI [http://127.0.0.1:8082](http://127.0.0.1:8082).

`yarn verify` does not start the cluster. `.github/workflows/dev-cluster.yml` is a separate smoke test (`workflow_dispatch`, and pull requests that change the cluster files).

## Agent packages

Instructions are in `.apm/`. The CLI is APM 0.40.0.

```bash
apm install --frozen
apm compile
apm audit --ci
```
