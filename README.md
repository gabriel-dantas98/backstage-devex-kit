# devexkit (provisional name)

Plugin pack **for Backstage**. Not affiliated with or endorsed by the Backstage project or the Linux Foundation.

| package                                                              | role                                                                                                                               |
| -------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------- |
| `@devexkit/backstage-plugin-ui-kit`                                  | UI blocks on top of `@backstage/ui` (CI/CD table, homepage widgets); also distributed as a shadcn-style registry (`registry.json`) |
| `@devexkit/backstage-plugin-platform-bots` (+ `-backend`, `-common`) | Platform Bots (skeleton)                                                                                                           |

## Develop

```bash
yarn install
yarn dev          # ui-kit dev app on :3000 and platform-bots backend on :7007
yarn start:bots   # platform-bots frontend dev app (needs yarn start-backend)
yarn tsc && yarn test && yarn build
yarn test:e2e     # Playwright
yarn registry:build && npx shadcn@latest add ./public/r/cicd-table.json   # see docs/registry.md
```

Requires Node 24.15+ (Backstage create-app requirement as of 1.57) and Yarn 4 (vendored in `.yarn/releases`).
Releases use changesets: `yarn changeset`. Publishing is manual (`.github/workflows/release.yml`) and needs an owner OK.
