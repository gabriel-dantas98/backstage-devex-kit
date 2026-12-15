# Package ownership

Plugin authors should be able to consume shared blocks and contracts without installing another plugin's implementation.

## Sub-features

- `packages` checks names, roles, family membership and runtime edges.
- `ownership` checks the public contract and its consumers.
- `lint` checks the effective policy for each source file.

## How to get to it (user POV)

Run the package check from the root, run `yarn architecture` or inspect the Backstage package boundaries and Backstage ESLint policy checks on the PR.

## Driving it with Node, Yarn and Git

Preconditions: use the candidate checkout. The full ESLint journey needs the installed dependencies.

- **Inspect scope.** Run `git diff --name-status origin/main...HEAD`, `git diff HEAD --name-status` and `git status --short`. For each affected workspace inspect its manifest, public exports and imports. Use `git grep -n '@devex-kit/backstage-plugin-' -- plugins` to find consumers. For agent-only changes report whether any runtime edge changed.
- **Verify ownership.** Compare the change with [ADR011](https://backstage.io/docs/architecture-decisions/adrs-adr011/) and [Qeta](https://github.com/drodil/backstage-plugin-qeta/tree/main/plugins). Identify the caller, package and role that own each new API. Check default plugin export, registration, matching pluginId, public library imports and separation of portable contracts from host state. A reusable React block belongs in a web library. Authentication and persistence belong with the owning integration.
- **Check manifests.** Run `record packages node scripts/architecture/packages.mjs` and `record package-tests node --test scripts/architecture/packages.test.mjs`. Require the workspace count to match `git ls-files 'plugins/*/package.json' | wc -l` for a committed tree and all rejection tests to pass.
- **Check policy.** Run `record architecture yarn architecture` and `record lint yarn lint:all` for code or policy changes. Expect both to exit zero, the negative fixtures to be rejected and the source count to be nonzero. Verify any new package uses the shared ESLint factory.

## Gotchas

- A clean dependency graph cannot decide if an API is reusable. Explain each new dependency and why its boundary fits. Preserve existing app entry points or document the breaking change.
- Fetch the base ref if missing. A dev app can compose plugins through devDependencies. An import in production source still needs a compatible runtime dependency.
