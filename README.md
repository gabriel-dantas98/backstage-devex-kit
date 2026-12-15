# backstage-devex-kit

Plugin pack **for Backstage**. Not affiliated with or endorsed by the Backstage project or the Linux Foundation.

| package                                                               | role                                                                                            |
| --------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------- |
| `@devex-kit/backstage-plugin-ui-kit`                                  | Pipelines page and Home widget for Backstage apps                                               |
| `@devex-kit/backstage-plugin-ui-kit-react`                            | Shared blocks on `@backstage/ui` for plugin authors and the [shadcn registry](docs/registry.md) |
| `@devex-kit/backstage-plugin-platform-bots` (+ `-backend`, `-common`) | Platform Bots workspace: sidebar, chat, activity stream, bot info. Dev data is in-memory.       |

See [Plugin architecture](docs/architecture/README.md) for package boundaries and the Backstage and Qeta references.

## Develop

```bash
yarn install
yarn dev          # ui-kit dev app on :3000 and platform-bots backend on :7007
yarn start:bots   # platform-bots frontend dev app (needs yarn start-backend)
yarn architecture # package families, runtime dependencies, ESLint policy and regression tests
yarn verify       # architecture, lint, prettier, tsc, build, unit tests, registry build and consumer check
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
