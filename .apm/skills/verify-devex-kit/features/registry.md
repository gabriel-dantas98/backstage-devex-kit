# Registry blocks

A Backstage app can copy shared components and a Home widget without installing a DevEx Kit npm package.

## Sub-features

- `blocks` exposes the items listed in `registry.json`.
- `dependencies` brings in the table, status filters, editor and Markdown renderer through `registryDependencies`.
- `consumer` registers the Home widget and typechecks the copied examples in a temporary Backstage app.

## How to get to it (user POV)

Follow `docs/registry.md` from a consuming app. The isolated consumer requests eight `@devex-kit` blocks and receives four dependencies.

| Requested blocks                          | Dependencies installed automatically |
| ----------------------------------------- | ------------------------------------ |
| `pipelines-widget`                        | `cicd-table`                         |
| `platform`, `observability`               | `status-filters`                     |
| `scaffold`                                | `code-editor` → `markdown-view`      |
| `changes`, `topology`, `trace`, `quality` | None                                 |

## Driving it with Yarn and Node

Preconditions include an immutable install and the candidate registry manifest.

- **Build.** Run `record registry yarn registry:build`. Inspect `public/r/<name>.json` for each changed item. Require nonempty file content and the destinations in `registry.json`.
- **Check widget imports.** Run `record imports node --test scripts/architecture/registry.test.mjs`. Expect relative imports to resolve within the copied widget and table.
- **Check the isolated app.** Run `record consumer yarn registry:verify`. The shadcn CLI installs from a loopback registry. Expect 12 blocks and 50 unique file paths in the current fixture. Count them with `grep '^Installed ' "$proof/consumer.log" | sort -u | wc -l`. Confirm the app typechecks without DevEx Kit package dependencies or imports.

## Gotchas

- The table bundles the same status files as `status-filters`, plus `tokens/tokens.css`, the primitives and `markdown/sanitize-href.ts`. Shared destinations must have identical content. Both `platform` and `observability` need explicit filter dependencies for standalone installs.
- The fixture in `scripts/architecture/verify-registry-consumer.mjs` covers a subset of the registry. Check changes to other items separately. The helper removes the temporary app and server after the check. Keep generated files out of commits and use Playwright to verify rendering.
