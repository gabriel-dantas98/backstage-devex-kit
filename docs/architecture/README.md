# Plugin architecture

We follow [Backstage ADR011](https://backstage.io/docs/architecture-decisions/adrs-adr011/) and the [Backstage dependency graph](https://backstage.io/docs/overview/architecture-overview/). Compare [Qeta's registration](https://github.com/drodil/backstage-plugin-qeta/blob/main/plugins/qeta/src/index.tsx) with [its public React API](https://github.com/drodil/backstage-plugin-qeta/blob/main/plugins/qeta-react/src/index.ts) when designing integrations.

## 001 · Package boundaries

Use `@devex-kit/backstage-plugin-<id>` and the suffix of the role below. Each workspace lists its whole family, including itself, in `backstage.pluginPackages` with a shared `pluginId`. Create a library when a consumer needs the contract.

| Suffix            | Role                   | Local runtime dependencies |
| ----------------- | ---------------------- | -------------------------- |
| none              | frontend-plugin        | web and common libraries   |
| -module-…         | frontend-plugin-module | web and common libraries   |
| -react            | web-library            | web and common libraries   |
| -common           | common-library         | common libraries           |
| -backend          | backend-plugin         | node and common libraries  |
| -backend-module-… | backend-plugin-module  | node and common libraries  |
| -node             | node-library           | node and common libraries  |

Applications compose plugin implementations. A plugin's dev app can depend on additional plugins via devDependencies. Inside plugin source, use a library's public entry point. Keep the plugin instance as the default export for discovery. For replaceable services, prefer a Utility API on the frontend and extension points on the backend.

## 002 · UI Kit distribution

Use `ui-kit-react` for reusable blocks. Keep the page, Home widget registration and development app in `ui-kit`. Existing app imports from `ui-kit` continue to work. Other plugins depend directly on `ui-kit-react`. Theme persistence and bot runtime adapters belong in the consuming plugins.

The [registry](../../registry.json) copies the same block sources. For the Home widget the registry places the summary implementation next to the extension, in place of the package's relative re-export. This keeps the copied files independent of DevEx Kit packages.

## 003 · Portal composition and service data

The [integrated app](../../plugins/theme-customizer/dev/index.tsx) registers navigation, Home and Catalog overrides. The host owns the plugin instances. The UI Kit consumes Catalog React APIs and retains the entity route, tabs, inspection dialog and favorites. Hosts can keep their existing Scaffolder at `/create` by omitting the starter pages.

The [UI Kit backend](../../plugins/ui-kit-backend/README.md) authenticates users and restricts reads to configured resources. The frontend consumes typed responses defined in `ui-kit-common` via Backstage discovery and fetch APIs. A catalog annotation associates an entity with a configuration ID. The backend checks access independently for every request. Credentials and provider queries stay on the server.

## Verification

Run `yarn architecture` before review. The two GitHub Actions check runs are available on pull requests and merge groups.

- **Backstage package boundaries** checks folder names, roles, family membership and local runtime dependencies including peers and optional packages.
- **Backstage ESLint policy** inspects the effective ESLint config and lints every JS/TS source in `plugins/*/src`. The Backstage rules for mixed plugins, cross-package relative imports, self-imports, private subpaths and undeclared imports must be errors without exclusions. ESLint ignores and inline directives cannot exempt source files. Dev app setup remains outside this stricter policy.

Keep the package ESLint config wired to `scripts/architecture/eslint.cjs`. Extend the positive and negative tests alongside policy changes. The checks cover mechanical constraints. Reviewers still decide whether an API belongs in a library and whether an extension works in a consuming app.

## Agent verification

The [verify-devex-kit skill](../../.apm/skills/verify-devex-kit/SKILL.md) pairs the automated checks with a review of the actual consumers and a [feature map](../../.apm/skills/verify-devex-kit/features/README.md). Start there before handing off a change. The map covers package ownership, agent instructions, registry delivery and both development apps.

Edit the source under `.apm/skills/verify-devex-kit`. APM deploys it to `.agents/skills` and `.claude/skills`. Cursor's project skill links to the same source. After installing and compiling, run `./scripts/architecture/verify-agents.sh` to verify the three entry points. The APM workflow runs this check on every pull request to main. Use pstack's `/maintain-verification-skill` when behavior or entry points change.
