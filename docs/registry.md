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

2. `npx shadcn@latest add @devex-kit/cicd-table` (or `@devex-kit/bot-avatar`, or a local `public/r/<name>.json` path / URL).

Files land in `src/components/devex-kit/*` (items use `registry:file` + `target: "~/..."`, see docs in fase2.md for why).
