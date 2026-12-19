# Backstage DevEx Kit

A developer portal built on Backstage. Search the software catalog, find a service's owner and dependencies, inspect a pull request or follow a slow request from logs to a trace.

[Watch the 42-second portal tour](docs/media/portal.mp4) · [Investigate an incident](docs/media/developer-hub.mp4) · Portuguese captions &nbsp; · &nbsp; [Run locally](#develop) · [Install the page overrides](plugins/ui-kit/README.md#replace-backstage-pages) · [Browse the registry](docs/registry.md)

[![Developer home with a searchable Backstage catalog, starred components, pipeline activity and developer tools](docs/media/home.png)](docs/media/home.png)

## Inside the portal

The development app replaces the default navigation, Home, catalog index, entity header and overview. These pages use the Backstage catalog API and the signed-in user's favorites. The local catalog combines [sample entities](dev/catalog/entities.yaml) with the [repository component](catalog-info.yaml).

| Find and understand a service                                                                                  | Start and operate a service                                                                                                     |
| -------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------- |
| [![Software catalog filtered to components](docs/media/software-catalog.png)](docs/media/software-catalog.png) | [![Service template, team and generated catalog descriptor](docs/media/create.png)](docs/media/create.png)                      |
| **Catalog** · Open your favorites or filter by kind, owner and lifecycle. Share the filtered URL.              | **Create** · Preview and download two local YAML files. Nothing is provisioned.                                                 |
| [![Payments API entity with relationships and latency](docs/media/entity.png)](docs/media/entity.png)          | [![Developer hub showing a latency alert and three ready replicas](docs/media/developer-hub.png)](docs/media/developer-hub.png) |
| **Entity** · Follow ownership and API relationships, or inspect the registered YAML.                           | **Developer hub** · Investigate the sample payments incident.                                                                   |

## Connect your tools

Run `yarn dev:github` instead of `yarn dev`, choose **Enter** and open the [repository entity](http://localhost:3000/catalog/default/component/backstage-devex-kit?view=changes). The backend reads [PR #17](https://github.com/gabriel-dantas98/backstage-devex-kit/pull/17) from the public GitHub API. No token is needed. Anonymous rate limits apply.

[![Public pull request loaded by the GitHub adapter with description and file changes](docs/media/github-connected.png)](docs/media/github-connected.png)

Use the [backend setup guide](plugins/ui-kit-backend/README.md) for Kubernetes deployments, Argo CD applications, GitHub pull requests, Prometheus metrics, Loki logs and OpenTelemetry traces from Tempo. Configure credentials and per-service access on the backend. The `devex-kit.io/service-id` annotation selects a service on its catalog entity. With a local cluster running, try [kagent](http://localhost:3000/catalog/default/component/kagent) in the integrated app.

## Component gallery

The examples below use demo data. Select any image to open it at full size.

| Investigate a request                                                                                                              | Explore the platform                                                                                                             |
| ---------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------- |
| [![Expanded HTTP 504 log with its trace ID, pod and version](docs/media/logs.png)](docs/media/logs.png)                            | [![Service dependency diagram with the payments API and its downstream queue](docs/media/topology.png)](docs/media/topology.png) |
| **Logs** · Filter by severity and open the failing request.                                                                        | **Topology** · See which services depend on each other.                                                                          |
| [![Trace waterfall with an 800 ms issuer call and a timeout](docs/media/trace.png)](docs/media/trace.png)                          | [![UI Showcase icon library with size options and JSX copying](docs/media/icons.png)](docs/media/icons.png)                      |
| **Traces** · Find the span that consumed most of the request time.                                                                 | **UI Showcase** · Search 48 icons and copy their JSX.                                                                            |
| [![Side-by-side pull request diff for a proposed checkout retry policy](docs/media/pull-request.png)](docs/media/pull-request.png) | [![Six service cards with owners, versions, latency and traffic](docs/media/catalog.png)](docs/media/catalog.png)                |
| **Pull requests** · Compare retry policies before rollout.                                                                         | **Service grid** · Find a service and its owner by health or version.                                                            |

<details>
<summary>Refresh the screenshots</summary>

With the local demo running and Playwright Chromium installed, run `node scripts/capture-readme.mjs` from the repository root. To use a system browser instead, set `CHROMIUM_PATH` to its executable. The script signs in as a guest and updates the demo PNGs in `docs/media/`. For the public PR screenshot, switch to `yarn dev:github` and run `node scripts/capture-readme.mjs --github`. Use the supplied sample configurations to avoid capturing private data.

</details>

## Explore the developer experience

Run `yarn dev` and choose **Enter** to sign in as a guest. These examples use local fixtures. You can explore the complete workflow without cloud credentials or a cluster.

- [Compare demos](http://localhost:3000/compare) pairs 12 destinations with [Backstage Demo](https://demo.backstage.io/). Select a destination, then open each portal in a separate window. Browser settings may open tabs instead. The local guest's **My Group** goes to Payments. The catalog, API definitions, domains and extension tree come from the running app. Search, Notifications and TechDocs use their Backstage backends. Tech Radar shows sample data and Create runs Scaffolder tasks. Local draft downloads have no history. The launcher only sends the selected public path to Backstage.
- [Home](http://localhost:3000/) opens the developer workspace. Star a service or search for `payments-api`. Follow its owner to the team, open an API definition or use **Inspect YAML**. The [catalog](http://localhost:3000/catalog) supports grid and list views.
- [Create component](http://localhost:3000/create) opens Backstage Scaffolder. Choose the descriptor template, verify a catalog owner and follow the task in **Tasks**. It writes to an ephemeral workspace. [Download YAML](http://localhost:3000/draft) prepares independent local drafts.
- [Developer hub](http://localhost:3000/ui-kit/service) opens a latency incident for `payments-api`. Choose **Inspect logs**, search for `504`, expand the timeout and choose **Open trace**. Compare the rollout, PR and test results before drafting a handoff.
- [Demo service grid](http://localhost:3000/ui-kit/service?view=catalog) shows six services with health and owner filters. Choose **New service** to download a catalog entry and an illustrative infrastructure request. Nothing is provisioned.
- [UI Showcase](http://localhost:3000/ui-kit/showcase) contains 22 interactive examples with copyable TSX. Try the [icon pack](http://localhost:3000/ui-kit/showcase?example=icons), [diff viewer](http://localhost:3000/ui-kit/showcase?example=diff) or [YAML editor](http://localhost:3000/ui-kit/showcase?example=editor).

See the [developer jobs map](docs/developer-jobs.md) for the decisions each example supports and the integration gaps. Use [UI Kit React](plugins/ui-kit-react/README.md) inside another plugin or [copy a block](docs/registry.md) through the registry.

## Experiment — GitHub Actions in the catalog

How much of the kit could we reuse to find a failed CI step from a service page? This **documentation-only prototype** used real public workflow runs. The development app does not include the tab.

[Read the case study and measurement notes](docs/github-actions.md) · [Watch the 21-second walkthrough with Portuguese captions](docs/media/github-actions.mp4) · [View on mobile](docs/media/github-actions-mobile.png)

[![Prototype of GitHub Actions in Backstage showing a run history, status filters and a shortcut to the latest failure](docs/media/github-actions.png)](docs/media/github-actions.png)

## Packages

[Install and verify in a clean Backstage app](docs/clean-install.md)

| package                                                                          | role                                                                                            |
| -------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------- |
| `@devex-kit/backstage-plugin-ui-kit`                                             | Home and catalog overrides, navigation, Developer hub, UI Showcase and pipelines                |
| `@devex-kit/backstage-plugin-ui-kit-react`                                       | Shared blocks on `@backstage/ui` for plugin authors and the [shadcn registry](docs/registry.md) |
| [`@devex-kit/backstage-plugin-ui-kit-backend`](plugins/ui-kit-backend/README.md) | Authenticated, read-only service connections                                                    |
| [`@devex-kit/backstage-plugin-ui-kit-common`](plugins/ui-kit-common/README.md)   | Shared provider data contracts                                                                  |
| `@devex-kit/backstage-plugin-theme-customizer`                                   | Per-user theme controls backed by StorageApi                                                    |
| `@devex-kit/backstage-plugin-platform-bots` (+ `-backend`, `-common`)            | Platform Bots workspace: sidebar, chat, activity stream, bot info. Dev data is in-memory.       |

See [Plugin architecture](docs/architecture/README.md) for package boundaries and the Backstage and Qeta references.

## Develop

```bash
yarn install
yarn dev          # integrated portal on :3000 and dev backend on :7007
yarn dev:github   # same portal with a read-only public GitHub sample
yarn start:bots   # standalone frontend instead of yarn dev (needs yarn start-backend)
yarn architecture # package families, runtime dependencies, ESLint policy and regression tests
yarn verify       # architecture, lint, prettier, tsc, build, unit tests, registry build and consumer check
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

## Explore the portal architecture

[Portal architecture and route comparison (PT-BR)](docs/architecture/portal.md) maps the 12 destinations, the source packages, native Backstage APIs and demo limitations. [Customize sign-in](plugins/ui-kit/README.md#customize-sign-in) without changing the authentication provider.

To read the documentation inside the portal, install `mkdocs-techdocs-core==1.7.0` in a Python 3.12 virtual environment and activate it before `yarn dev`. The development backend builds three sites with MkDocs. Run `yarn docs:build` after editing the guides. Open [TechDocs](http://localhost:3000/docs), select **All** and choose **backstage-devex-kit**. The [route comparison](http://localhost:3000/docs/default/component/backstage-devex-kit/architecture/portal/) is available directly. On a cold start, search needs a few seconds to build both local indexes. With no MkDocs installation the reader can only serve previously built sites.

## Try the investigation demo

Run `yarn dev`, visit `http://localhost:3000/ui-kit/pipelines` and click **Enter** for guest access.
Choose **Failed** and **Investigate**. Review the draft in Deploy, send it and open
`investigacao.md`. The demo uses local fixtures and in-memory messages shared between
guests. Use sample data only. Restarting the backend clears the conversation.

See [building another status view](plugins/ui-kit/README.md#build-another-status-view) for the reusable
engine and optional route binding. The standalone bots app still works at
`/platform-bots`. Both frontends use port 3000, so run only one dev app at a time.

## Local Kubernetes (k3d + kagent)

`yarn dev:cluster up` downloads pinned binaries into `.dev-cluster/bin` (gitignored), creates a one-node k3d cluster, and installs kagent. `yarn dev:cluster status` prints pods, harnesses, and agents. `yarn dev:cluster down` deletes the cluster and the local kubeconfig.

Pins live only in `dev/k8s/versions.env`: k3d v5.9.0, k3s `v1.37.3-k3s1` by digest (Kubernetes 1.37, required for `PodCertificateRequest`), kubectl v1.37.3, Helm v3.22.2, kagent CLI and chart 1.0.1, Agent Substrate charts 1.0.0. The script renders the kagent CLI config from that file. The worker image and the bundled Postgres image are digest-pinned. Chart OCI digests are checked with `helm show chart` before install. `kagent install` forwards the chart version to `helm --version`, which accepts a semver and rejects a digest, so the digest cannot be the version string itself. The command is idempotent. A second `up` upgrades in place. If the kubelet does not match the pin, it stops and tells you to run `down` first. `down` also removes the iptables-legacy bridge rules `up` added.

Docker must be running. `python3` and `curl` too. Flannel uses `host-gw` because this is one node and some kernels ship without `CONFIG_VXLAN`. kube-proxy uses nftables mode so service rules do not need the `xt_statistic` match, which those kernels also omit. If the host still has an iptables-legacy `FORWARD DROP` next to Docker's nftables rules, the script opens the k3d bridge there. `OPENAI_API_KEY` is read from the environment and stored only in a Kubernetes Secret. If it is unset, install uses a placeholder so the control plane still starts; model calls fail until you export a real key and run `up` again. Do not commit `.dev-cluster/` (kubeconfig and the Backstage token) or the key.

After `up`:

```bash
yarn start-backend   # loads app-config.cluster.yaml
yarn start:bots      # /platform-bots shows the kagent status line
```

[Platform Bots](plugins/platform-bots-backend/README.md) lists only discovered Agents when cluster settings are present. Configure an AG-UI gateway to enable chat with metrics, function calls and chart artifacts. Discovery alone is read-only.

The Kubernetes plugin uses cluster `dev` (the same name as `PlatformBot.placement.cluster`) with a read-only service account. Catalog entity `component:default/kagent` is the kagent namespace. `GET /api/platform-bots/kagent` lists Agents and Harnesses in `kagent` and `platform-bots`. Port-forwards: controller [http://127.0.0.1:8083](http://127.0.0.1:8083), UI [http://127.0.0.1:8082](http://127.0.0.1:8082).

`yarn verify` does not start the cluster. `.github/workflows/dev-cluster.yml` is a separate smoke test (`workflow_dispatch`, and pull requests that change the cluster files).

## Agent packages

Instructions are in `.apm/`. The CLI is APM 0.40.0.

```bash
apm install --frozen
apm compile
apm audit --ci
```

This project is independent of the Backstage project and the Linux Foundation and is not endorsed by either.
