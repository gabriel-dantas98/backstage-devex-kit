---
description: Repository map, commands, dev servers, and the APM workflow
---

# backstage-devex-kit

Backstage plugin monorepo with eight workspaces. Dev apps live inside runnable plugins (same shape as `drodil/backstage-plugin-qeta`).

| package                                             | path                            | role                                                                  |
| --------------------------------------------------- | ------------------------------- | --------------------------------------------------------------------- |
| `@devex-kit/backstage-plugin-ui-kit`                | `plugins/ui-kit`                | UI Kit frontend plugin. Portal pages and Home extensions              |
| `@devex-kit/backstage-plugin-ui-kit-react`          | `plugins/ui-kit-react`          | Shared React blocks on `@backstage/ui` and source for `registry.json` |
| `@devex-kit/backstage-plugin-ui-kit-backend`        | `plugins/ui-kit-backend`        | Authenticated service data and read-only provider adapters            |
| `@devex-kit/backstage-plugin-ui-kit-common`         | `plugins/ui-kit-common`         | Portable contracts shared by the UI Kit frontend and backend          |
| `@devex-kit/backstage-plugin-theme-customizer`      | `plugins/theme-customizer`      | Theme settings, identity, storage and integrated dev app              |
| `@devex-kit/backstage-plugin-platform-bots`         | `plugins/platform-bots`         | Frontend. Page `/platform-bots`                                       |
| `@devex-kit/backstage-plugin-platform-bots-backend` | `plugins/platform-bots-backend` | Backend plugin. Guest auth in dev                                     |
| `@devex-kit/backstage-plugin-platform-bots-common`  | `plugins/platform-bots-common`  | Shared types                                                          |

Requires **Node 24.15+** (`.nvmrc` is `24`, `engines` is `^24.15.0 || ^26.13.0`) and **Yarn 4.18.1** (vendored at `.yarn/releases/yarn-4.18.1.cjs`, `packageManager` field). Node 22 breaks current Backstage CLI / create-app.

This file is generated. Edit `.apm/instructions/`, then run `apm install` and `apm compile`. Do not edit `AGENTS.md` or `CLAUDE.md` by hand.

## Cursor Cloud

`.cursor/environment.json` installs Node 24.23.0 into `/usr/local` (`cloud-agent-base.sh`) and then dependencies (`cloud-agent-install.sh`: `yarn install --immutable`, Playwright Chromium, APM 0.40.0, `apm install --frozen`). Nothing listens on boot: the two frontends both want port 3000, and Playwright starts its own servers.

Cloud agent shells often resolve `node` to Node 22 (`/exec-daemon/node` or nvm) even after that install. Before any `node` / `yarn` command:

```bash
export PATH="/usr/local/bin:$PATH"
hash -r
node -v # v24.x
```

## Commands

All commands except `yarn test:watch` run once.

| command                    | what                                                                                    |
| -------------------------- | --------------------------------------------------------------------------------------- |
| `yarn install --immutable` | install from the lockfile                                                               |
| `yarn tsc`                 | typecheck (`tsc`, incremental)                                                          |
| `yarn tsc:full`            | typecheck without `skipLibCheck` / incremental                                          |
| `yarn test`                | unit tests, one shot                                                                    |
| `yarn test:all`            | unit tests + coverage, one shot                                                         |
| `yarn test:watch`          | Jest watch. Humans only. Hangs agents                                                   |
| `yarn avatars:generate`    | Rebuild bot avatars from pixel matrices                                                 |
| `yarn architecture`        | Test and check package boundaries and effective ESLint rules                            |
| `yarn lint:all`            | eslint all packages                                                                     |
| `yarn prettier:check`      | prettier                                                                                |
| `yarn build`               | `backstage-cli repo build --all`                                                        |
| `yarn registry:build`      | `shadcn build` → `public/r/*.json` (gitignored)                                         |
| `yarn registry:verify`     | Install registry blocks in a temporary Backstage app and typecheck it                   |
| `yarn test:e2e`            | Playwright. Set `CI=true` so it does not reuse a server you already have                |
| `yarn verify`              | architecture, lint:all, prettier, tsc, build, test:all, registry:build, registry:verify |
| `yarn check`               | `verify` then `test:e2e`                                                                |

`yarn lint` is `lint --since origin/main` (needs a full fetch of `origin/main`). Agents should use `yarn lint:all`. CI runs `lint:all`, `prettier:check`, `tsc`, `build`, `test:all`, `registry:build`, `registry:verify`, and `test:e2e` (see `.github/workflows`). The APM drift check is `.github/workflows/apm.yml`.

## Dev servers

Run from the repo root. One frontend at a time.

| command              | process                                                                  | URL                                                                         |
| -------------------- | ------------------------------------------------------------------------ | --------------------------------------------------------------------------- |
| `yarn start-backend` | Platform Bots, UI Kit and Backstage catalog backend                      | http://localhost:7007 (`/api/platform-bots/health`, `/api/ui-kit/services`) |
| `yarn start:bots`    | platform-bots dev app                                                    | http://localhost:3000/platform-bots                                         |
| `yarn dev`           | Integrated portal with Developer home, catalog, UI Kit and Platform Bots | http://localhost:3000/                                                      |
| `yarn dev:github`    | Integrated portal with the public GitHub example                         | http://localhost:3000/ui-kit/service?service=devex-kit&view=changes         |
| `yarn start`         | Same integrated frontend only                                            | http://localhost:3000/                                                      |

The integrated frontend in `plugins/theme-customizer/dev/index.tsx` binds UI Kit’s optional bots route to Platform Bots. The development backend in `plugins/platform-bots-backend/dev/index.ts` registers both plugins and always runs the Backstage catalog with sample entities from `dev/catalog/entities.yaml`. The catalog works without k3d. Use **Enter** for guest access.

- `/` opens **Developer home**. The `/home` alias reaches the same page. It lists the guest team's services and a feed of what needs attention. Search the catalog here or follow **Create component**.
- `/catalog` filters software entities by kind, owner and lifecycle. Open `/catalog/default/component/payments-api` to check the entity header and overview.
- `/create` uses UI Kit’s `ServiceScaffold` for local YAML downloads. It does not register entities or provision infrastructure.
- `/ui-kit/service` uses demo data. It follows `payments-api` from a latency spike to logs, a trace and an editable investigation draft.
- `/ui-kit/service?service=<configured-id>` displays connected data. Configure `developerHub.services` in the ignored `app-config.local.yaml` and list permitted user entity refs in each service’s `allowedUsers`. Keep provider credentials on the backend. Use synthetic data for guest tests.
- `/ui-kit/showcase` demonstrates reusable developer tools from `plugins/ui-kit-react`, including service cards, charts, logs, topology, editors, PRs and diffs. Examples use demo data.
- `/theme-customizer` controls theme settings across pages.
- `/ui-kit/pipelines` → **Failed** → **Investigate** opens a draft in Deploy. Review the draft, send it and open `investigacao.md`. This flow needs both servers.
- `/platform-bots` opens the chat workspace. Use `yarn start:bots` with `yarn start-backend` for standalone bot testing.

`yarn dev:github` loads `app-config.github.yaml` in place of `app-config.local.yaml` to read this project’s public PR #17 without credentials. External GitHub access and rate limits apply. Plain `yarn dev` uses local configuration when present.

The guest provider is configured in `app-config.yaml`. Seeded bots include Deploy (Antena), Docs (CRT), Custo (Cápsula), Drift (Esteira), Plantão (Sirene), in groups Entrega, FinOps, Plataforma. Bot state is in-memory in the plugin router; Backstage itself still uses sqlite `:memory:`.

The workspace lists those bots with pixel-art avatars. Open Deploy to see the chat, the activity stream, and the info panel (click the bot name). The selected avatar thinks while a send is in flight and responds while the reply streams.

`yarn test:e2e` runs the integrated suite (`playwright.config.ts`) and then standalone bot tests (`playwright.bots.config.ts`). Stop manual servers before testing. Both configurations need ports 3000 and 7007.

## Local Kubernetes

`yarn dev:cluster up` creates a k3d cluster and installs kagent. `yarn dev:cluster down` deletes it and the iptables-legacy rules `up` added. Pins are only in `dev/k8s/versions.env` (k3d v5.9.0, k3s v1.37.3-k3s1 by digest, Helm v3.22.2, kubectl v1.37.3, kagent CLI and chart 1.0.1, Agent Substrate charts 1.0.0). The script renders the kagent CLI config from that file. The worker image and the bundled Postgres image are digest-pinned. Chart OCI digests are checked before install; `kagent install` can only pass a semver to `helm --version`. Idempotent. Binaries land in `.dev-cluster/bin` (gitignored).

Docker is required, plus `python3` and `curl`. Flannel uses `host-gw` (one node; some kernels have no `CONFIG_VXLAN`). kube-proxy uses nftables mode so rules do not need `xt_statistic`. If iptables-legacy `FORWARD` is `DROP` beside Docker's nftables rules, the script opens the k3d bridge there. `OPENAI_API_KEY` is read from the environment and stored only in a Kubernetes Secret. If it is unset, install uses a placeholder so pods start; model calls fail until a real key is exported and `up` runs again. Never commit `.dev-cluster/` (kubeconfig, service-account token) or an API key.

After `up`, `yarn start-backend` and `yarn start:bots` load `app-config.cluster.yaml`. The Kubernetes plugin uses cluster `dev`. The cluster configuration keeps the portal catalog entries alongside the kagent component and exposes `/ui-kit/service?service=kagent-dev` when no other services array overrides it. `GET /api/platform-bots/kagent` lists Agents and Harnesses. Port-forwards: controller `127.0.0.1:8083`, UI `127.0.0.1:8082`.

`yarn verify` does not start the cluster. `.github/workflows/dev-cluster.yml` is the smoke test (`workflow_dispatch`, and pull requests that touch the cluster files).

## Agent packages (APM)

`apm.yml` is the manifest. `apm.lock.yaml` pins every dependency commit and the hash of every deployed file. Targets are Cursor, Claude Code, and Codex.

| path                                                                                                    | commit? | why                                                            |
| ------------------------------------------------------------------------------------------------------- | ------- | -------------------------------------------------------------- |
| `apm.yml`, `apm.lock.yaml`                                                                              | yes     | what to install, and the exact commits                         |
| `.apm/`                                                                                                 | yes     | instructions authored in this repo                             |
| `AGENTS.md`, `CLAUDE.md`                                                                                | yes     | `apm compile` output; harnesses read them without running APM  |
| `.cursor/rules/*.mdc`                                                                                   | yes     | Cursor rules from `apm install`                                |
| `.agents/skills/`, `.claude/skills/`, `.claude/agents/`, `.codex/` (`.codex/agents`), `.cursor/agents/` | no      | gitignored deploy output; `apm install --frozen` restores them |
| `apm_modules/`                                                                                          | no      | gitignored download cache; `apm install` rebuilds it           |

Add a skill (full commit, not a moving branch):

```bash
apm install owner/repo#<40-char-commit> --skill <skill-name>
apm compile
```

After editing `.apm/instructions/`:

```bash
apm install
apm compile
```

Commit the manifest, the lockfile, and the generated files in the same change. CI runs `apm install --frozen`, `apm compile`, `git diff --exit-code`, and `apm audit --ci`.

Pinned dependencies (commit, not a moving branch):

- `backstage/backstage` at `24318cb168066c7db4a7b4ba28a699a4d5ad651e`, paths `.agents/skills/frontend-plugin-development` and `.agents/skills/backend-plugin-development`. Official skills for the new frontend system (`createFrontendPlugin`, dev app, tests) and the new backend system (router and service tests). This repo is both.
- `cursor/plugins` at `848dd7c4ce57b59a2a505ff9e2a972218e5d4389`, one entry per directory under `pstack/skills/`. `pstack/plugin.json` is an Agent Plugins v1 package. APM installs that format only for the `copilot` target and will not split it for Cursor, Claude, or Codex. The supported form is the skill path APM prints: `cursor/plugins/pstack/skills/<name>#<commit>`. Every skill is pinned. `pstack/agents/` stays out: those files belong to the plugin bundle, not the skill paths.
- `gabriel-dantas98/tapioca` at `ca6e0119b1a94a567a6524599f89a5154facde62`, the seven skills named in `apm.yml` and both agents. Skills are deployed loose into `.agents/skills/` and `.claude/skills/`. Agents land in `.cursor/agents/`, `.claude/agents/`, and `.codex/agents/`. The native plugin path does not load in non-interactive Claude. The manifests declare no MCP servers.

No MCP servers. Anything useful (GitHub, hosted docs) needs a token, and this repo has no secret store.

## Conventions

- Changesets: `yarn changeset` when a published plugin changes. CI runs `yarn changeset status --since=origin/main` on pull requests. Root-only tooling changes do not need one.
- Package names stay `@devex-kit/backstage-plugin-*`. New plugins go in `plugins/*` and match the qeta layout (`src/`, `dev/`, package `backstage.role`).
- Do not `npm publish` / `yarn release`. `.github/workflows/release.yml` is `workflow_dispatch` only and needs an owner OK.
- `npmMinimalAgeGate: 3d` in `.yarnrc.yml`: a brand-new registry version will not install. Do not bump dependencies just to try.

## Traps

- `yarn test` without `--watchAll=false` (or `CI=true`) enters Jest watch on a TTY and never exits. The root `test` / `test:all` scripts pass `--watchAll=false`. Workspace scripts (`yarn workspace <pkg> test`) do not.
- The integrated app and standalone Platform Bots both bind :3000. Stop one before starting the other. Playwright's `webServer` also binds :3000 and :7007.
- `CI=true` makes Playwright refuse `test.only` and not reuse an existing server (`reuseExistingServer: !process.env.CI`).
- `public/r/` is generated. Do not commit it.
- Backend dev DB is sqlite memory (`app-config.yaml`). No Postgres, no secrets.
