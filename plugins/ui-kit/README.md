# @devex-kit/backstage-plugin-ui-kit

UI kit for Backstage built on `@backstage/ui` (React Aria + `--bui-*` tokens, no Tailwind).

Blocks live in `src/blocks/*`. They are plain relative-import files so they can be shipped both as an npm package and as a shadcn-style registry (`/registry.json` at the repo root).

Dev app: `yarn start` at the repo root (frontend :3000; `yarn start-backend` provides guest auth on :7007).

## Theme controls

Reusable pieces for a Slack-style theme editor. The theme customizer plugin composes them; nothing here talks to `StorageApi`.

| export                                  | role                                                                                                         |
| --------------------------------------- | ------------------------------------------------------------------------------------------------------------ |
| `ColorSwatchPicker`                     | Swatches plus a native color input                                                                           |
| `FontPicker`                            | Curated `@fontsource` families (Inter, IBM Plex Sans, Atkinson Hyperlegible, JetBrains Mono) and a base size |
| `ThemePreviewCard`                      | Mini chrome rendered with the palette you pass in                                                            |
| `ContrastBadge`                         | WCAG ratio for one pair (`pass` / `warn` / `fail`)                                                           |
| `contrastRatio`, `contrastPairs`        | Contrast math                                                                                                |
| `serializeTheme`, `parseThemeInput`     | Share string and JSON, validated with zod                                                                    |
| `applyThemeDocument`, `useThemePreview` | Write BUI custom properties (and sidebar/header shell vars) on a `<style>` tag so the change is immediate    |
| `ThemeShowcase`                         | Gallery of the controls, mounted at `/ui-kit/theme`                                                          |

Fonts are bundled from `@fontsource/*` (latin 400/600 or 700). No Google Fonts CDN.

`applyThemeDocument` emits unlayered CSS for `:root` / `[data-theme-mode='light']` and `[data-theme-mode='dark']`, so both palettes stay live while Backstage flips `data-theme-mode`. `--bui-font-regular`, `--bui-font-monospace`, `--bui-font-size-*`, `--bui-radius-*`, and `--bui-space` cover type, corners, and density. The sidebar and page header still paint from the MUI theme, so the same stylesheet overrides those class names with `--devex-sidebar-*` and the accent color.
