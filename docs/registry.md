# Using the registry (shadcn CLI)

The registry is described by `/registry.json`; `yarn registry:build` writes `public/r/*.json`.

Consumer app, in `packages/app` (or wherever your `package.json` is):

1. Create `components.json` (the CLI refuses to work without it, and `shadcn init` cannot detect a Backstage app):

```json
{
  "$schema": "https://ui.shadcn.com/schema/components.json",
  "style": "default",
  "rsc": false,
  "tsx": true,
  "tailwind": {
    "config": "",
    "css": "",
    "baseColor": "",
    "cssVariables": false
  },
  "aliases": {
    "components": "@/components",
    "utils": "@/lib/utils",
    "ui": "@/components/ui",
    "lib": "@/lib",
    "hooks": "@/hooks"
  },
  "registries": { "@devex-kit": "https://<host>/r/{name}.json" }
}
```

2. `npx shadcn@latest add @devex-kit/cicd-table` (or `@devex-kit/bot-avatar`, or a local `public/r/<name>.json` path / URL).

For a standalone filter bar, use `@devex-kit/status-filters`. Import
`createStatusEngine` from `status-filters/status-engine` and `StatusFilters`
from `status-filters/status-filters` under the generated directory. The
`cicd-table` item already includes these files for offline installation.
Files land in `src/components/devex-kit/*`. To install the widget, use `npx shadcn@latest add @devex-kit/pipelines-widget` with the registry URL configured above. It also installs the table block. Import `pipelinesWidget` from `pipelines-widget/pipelines-widget` and add it to your frontend plugin's extensions. Both the widget and `PipelinesSummary` retain the same import path. Edit the copied `pipelines-widget/pipelines-source.ts` to replace the sample runs with your own.

The registry copies the reusable sources from `plugins/ui-kit-react` and the Home extension from `plugins/ui-kit`. Its local `./pipelines-summary` import resolves directly to the copied block, so consumers do not need either DevEx Kit package.

## Install developer tools

Choose the blocks your plugin needs. Keeping `baseColor` empty avoids fetching a remote Tailwind palette. The `cicd-table`, `status-filters` and `pipelines-widget` items bring their own `tokens/tokens.css` and need no Backstage UI package. The other blocks still use Backstage UI tokens. Load `@backstage/ui/css/styles.css` in your host frontend.

```bash
npx shadcn@latest add @devex-kit/platform @devex-kit/scaffold
npx shadcn@latest add @devex-kit/changes @devex-kit/quality
npx shadcn@latest add @devex-kit/observability @devex-kit/trace @devex-kit/topology
npx shadcn@latest add @devex-kit/code-editor
```

Registry files use relative imports. For example, import `LogViewer` from `./components/devex-kit/observability/observability` relative to your `src` directory. The showcase snippets use the package entry point instead.

## CSS imports in TypeScript 7

TypeScript 7 checks side-effect imports such as `import './platform.css'`. Backstage apps with CSS asset declarations already cover these imports. For a custom host with no CSS declarations, enable `allowArbitraryExtensions` and generate a sibling `platform.d.css.ts` containing `export {};` for each installed stylesheet. The isolated consumer does this after reading each CSS file, so misspelled imports still fail.

## Verify the installed blocks

Run `yarn install --immutable` followed by `yarn registry:build && yarn registry:verify`. The check serves 12 blocks on loopback. The project shadcn CLI installs the Home widget and the seven blocks in the first three commands, pulling in `cicd-table`, `status-filters`, `code-editor` and `markdown-view` transitively. It checks destination files and typechecks an isolated Backstage app without DevEx Kit packages. Yarn may refresh package metadata from npm in hardened mode on public pull requests. The check removes its temporary project and closes the server on exit.
