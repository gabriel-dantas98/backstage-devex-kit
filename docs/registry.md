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
    "baseColor": "neutral",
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

2. `npx shadcn@latest add @devex-kit/cicd-table` (or a local `public/r/cicd-table.json` path / URL).

Files land in `src/components/devex-kit/*`. To install the widget, use `npx shadcn@latest add @devex-kit/pipelines-widget` with the registry URL configured above. It also installs the table block. Import `pipelinesWidget` from `pipelines-widget/pipelines-widget` and add it to your frontend plugin's extensions. Both the widget and `PipelinesSummary` retain the same import path.

The registry copies the reusable sources from `plugins/ui-kit-react` and the Home extension from `plugins/ui-kit`. Its local `./pipelines-summary` import resolves directly to the copied block, so consumers do not need either DevEx Kit package.
