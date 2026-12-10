# backstage-devex-kit

Plugin pack **for Backstage**. Not affiliated with or endorsed by the Backstage project or the Linux Foundation.

| package                                                               | role                                                                                                                                               |
| --------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------- |
| `@devex-kit/backstage-plugin-ui-kit`                                  | UI blocks on top of `@backstage/ui` (CI/CD table, homepage widgets, theme controls); also distributed as a shadcn-style registry (`registry.json`) |
| `@devex-kit/backstage-plugin-theme-customizer`                        | Per-user theme customizer. Composes the ui-kit theme controls and saves with `StorageApi`                                                          |
| `@devex-kit/backstage-plugin-platform-bots` (+ `-backend`, `-common`) | Platform Bots workspace: sidebar, chat, activity stream, bot info. Dev data is in-memory.                                                          |

## Develop

```bash
yarn install
yarn dev          # theme customizer dev app (also mounts ui-kit) on :3000 and platform-bots backend on :7007
yarn start:bots   # platform-bots frontend dev app (needs yarn start-backend)
yarn verify       # lint, prettier, tsc, build, unit tests, registry:build (no watch)
yarn test         # unit tests, one shot; yarn test:watch for Jest watch
yarn test:e2e     # Playwright
yarn registry:build && npx shadcn@latest add ./public/r/cicd-table.json   # see docs/registry.md
```

Requires Node 24.15+ (Backstage create-app requirement as of 1.57) and Yarn 4 (vendored in `.yarn/releases`).
`yarn test` does not enter watch mode; use `yarn test:watch` locally if you want that.
Releases use changesets: `yarn changeset`. Publishing is manual (`.github/workflows/release.yml`) and needs an owner OK.
Cloud agents: see `AGENTS.md`.

## Agent packages

Instructions are in `.apm/`. The CLI is APM 0.40.0.

```bash
apm install --frozen
apm compile
apm audit --ci
```
