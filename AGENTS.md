# backstage-devex-kit

Plugin monorepo for Backstage. Not a Backstage app scaffold (`packages/app` does not exist). Four workspaces, dev apps live inside each plugin (same shape as `drodil/backstage-plugin-qeta`).

| package                                             | path                            | role                                                                |
| --------------------------------------------------- | ------------------------------- | ------------------------------------------------------------------- |
| `@devex-kit/backstage-plugin-ui-kit`                | `plugins/ui-kit`                | Blocks on `@backstage/ui`, also a shadcn registry (`registry.json`) |
| `@devex-kit/backstage-plugin-platform-bots`         | `plugins/platform-bots`         | Frontend. Page `/platform-bots`                                     |
| `@devex-kit/backstage-plugin-platform-bots-backend` | `plugins/platform-bots-backend` | Backend plugin. Guest auth in dev                                   |
| `@devex-kit/backstage-plugin-platform-bots-common`  | `plugins/platform-bots-common`  | Shared types                                                        |

Requires **Node 24.15+** (`.nvmrc` is `24`, `engines` is `^24.15.0 || ^26.13.0`) and **Yarn 4.18.1** (vendored at `.yarn/releases/yarn-4.18.1.cjs`, `packageManager` field). Node 22 breaks current Backstage CLI / create-app.

## Cursor Cloud

`.cursor/environment.json` installs Node 24.23.0 into `/usr/local` (`cloud-agent-base.sh`) and then dependencies (`cloud-agent-install.sh`: `yarn install --immutable` + Playwright Chromium). Nothing listens on boot: the two frontends both want port 3000, and Playwright starts its own servers.

Cloud agent shells often resolve `node` to Node 22 (`/exec-daemon/node` or nvm) even after that install. Before any `node` / `yarn` command:

```bash
export PATH="/usr/local/bin:$PATH"
hash -r
node -v   # v24.x
```

## Commands

All of these exit. They do not watch.

| command                    | what                                                                     |
| -------------------------- | ------------------------------------------------------------------------ |
| `yarn install --immutable` | install from the lockfile                                                |
| `yarn tsc`                 | typecheck (`tsc`, incremental)                                           |
| `yarn tsc:full`            | typecheck without `skipLibCheck` / incremental                           |
| `yarn test`                | unit tests, one shot                                                     |
| `yarn test:all`            | unit tests + coverage, one shot                                          |
| `yarn test:watch`          | Jest watch. Humans only. Hangs agents                                    |
| `yarn lint:all`            | eslint all packages                                                      |
| `yarn prettier:check`      | prettier                                                                 |
| `yarn build`               | `backstage-cli repo build --all`                                         |
| `yarn registry:build`      | `shadcn build` → `public/r/*.json` (gitignored)                          |
| `yarn test:e2e`            | Playwright. Set `CI=true` so it does not reuse a server you already have |
| `yarn verify`              | lint:all, prettier, tsc, build, test:all, registry:build                 |
| `yarn check`               | `verify` then `test:e2e`                                                 |

`yarn lint` is `lint --since origin/main` (needs a full fetch of `origin/main`). Agents should use `yarn lint:all`. CI runs `lint:all`, `prettier:check`, `tsc`, `build`, `test:all`, `registry:build`, and `test:e2e` (see `.github/workflows`).

## Dev servers

Run from the repo root. One frontend at a time.

| command                   | process                                        | URL                                                                            |
| ------------------------- | ---------------------------------------------- | ------------------------------------------------------------------------------ |
| `yarn start-backend`      | platform-bots backend                          | http://localhost:7007 (`/api/platform-bots/health`, `/api/platform-bots/bots`) |
| `yarn start:bots`         | platform-bots dev app                          | http://localhost:3000/platform-bots                                            |
| `yarn start` / `yarn dev` | ui-kit dev app (`dev` also starts the backend) | http://localhost:3000/ui-kit/pipelines                                         |

Auth is the guest provider (`app-config.yaml`). The dev app shows a sign-in page; click **Enter**. Seeded bots: Deploy, Docs, Custo, Drift, Plantão (groups Entrega, FinOps, Plataforma). Bot state is in-memory in the plugin router; Backstage itself still uses sqlite `:memory:`.

Browser check for platform-bots: backend + `yarn start:bots`, open `/platform-bots`, Enter. The workspace lists those bots. Open Deploy to see the chat, the activity stream, and the info panel (click the bot name). ui-kit e2e is `e2e-tests/ui-kit.spec.ts`. Platform bots e2e is `e2e-tests/platform-bots.spec.ts` and runs from `playwright.bots.config.ts` because that dev app also binds :3000. `yarn test:e2e` runs both configs.

## Conventions

- Changesets: `yarn changeset` when a published plugin changes. CI runs `yarn changeset status --since=origin/main` on pull requests. Root-only tooling changes do not need one.
- Package names stay `@devex-kit/backstage-plugin-*`. New plugins go in `plugins/*` and match the qeta layout (`src/`, `dev/`, package `backstage.role`).
- Do not `npm publish` / `yarn release`. `.github/workflows/release.yml` is `workflow_dispatch` only and needs an owner OK.
- `npmMinimalAgeGate: 3d` in `.yarnrc.yml`: a brand-new registry version will not install. Do not bump dependencies just to try.

## Traps

- `yarn test` without `--watchAll=false` (or `CI=true`) enters Jest watch on a TTY and never exits. The root `test` / `test:all` scripts pass `--watchAll=false`. Workspace scripts (`yarn workspace <pkg> test`) do not.
- ui-kit and platform-bots both bind :3000. Stop one before starting the other. Playwright's `webServer` also binds :3000 and :7007.
- `CI=true` makes Playwright refuse `test.only` and not reuse an existing server (`reuseExistingServer: !process.env.CI`).
- `public/r/` is generated. Do not commit it.
- Backend dev DB is sqlite memory (`app-config.yaml`). No Postgres, no secrets.
