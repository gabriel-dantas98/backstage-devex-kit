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
- **Check an isolated app.** Run `record consumer yarn registry:verify`. The repository's shadcn CLI installs `@devex-kit/pipelines-widget` from a loopback registry into a temporary Backstage app. Check the installed paths for both items and require the app to typecheck with the widget registered and no DevEx Kit package dependency.

## Gotchas

- The isolated check uses the project's Yarn cache after an immutable install. Run the build first. The test creates and removes its own temporary project and server. It verifies installation and types. Use Playwright for the running page. Keep generated files out of commits.
