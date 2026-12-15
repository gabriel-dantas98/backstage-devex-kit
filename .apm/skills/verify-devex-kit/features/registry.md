# Registry blocks

A Backstage app can copy a table and Home widget without installing a DevEx Kit npm package.

## Sub-features

- `table` delivers component, styles and demo runs.
- `widget` delivers the extension, summary and table dependency.

## How to get to it (user POV)

Follow `docs/registry.md` from a consuming app. The two items are `@devex-kit/cicd-table` and `@devex-kit/pipelines-widget`.

## Driving it with Yarn and Node

Preconditions: immutable install and the candidate registry manifest.

- **Build.** Run `record registry yarn registry:build`. Inspect `public/r/cicd-table.json` and `public/r/pipelines-widget.json`. Require nonempty file content and the destinations in `registry.json`.
- **Check imports.** Run `record imports node --test scripts/architecture/registry.test.mjs`. Expect the relative summary import to resolve to the copied component, with the table supplied through registryDependencies.
- **Check a consumer when changing install paths.** In a disposable configured Backstage app run `npx shadcn@latest add @devex-kit/pipelines-widget` against the candidate registry. Inspect the added files under `src/components/devex-kit` and typecheck the app. Report the consumer path separately if the registry is unavailable.

## Gotchas

- A registry build alone does not exercise installation. The CLI may access the network and modify the app. Never run the consumer step in a shared checkout. Keep generated files out of commits.
