# @devex-kit/backstage-plugin-ui-kit

UI kit for Backstage built on `@backstage/ui` (React Aria + `--bui-*` tokens, no Tailwind).

Blocks live in `src/blocks/*`. They are plain relative-import files so they can be shipped both as an npm package and as a shadcn-style registry (`/registry.json` at the repo root).

Dev app: `yarn start` at the repo root starts the theme-customizer dev app, which mounts this package (frontend :3000; `yarn start-backend` provides guest auth on :7007). `yarn workspace @devex-kit/backstage-plugin-ui-kit start` is this package alone.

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

Faces load when a theme selects them (`ensureFont`). They are SIL Open Font License 1.1, bundled from `@fontsource` (latin 400/600 or 700). No Google Fonts CDN.

| family                | license | source                                     |
| --------------------- | ------- | ------------------------------------------ |
| Inter                 | OFL 1.1 | https://github.com/rsms/inter              |
| IBM Plex Sans         | OFL 1.1 | https://github.com/IBM/plex                |
| Atkinson Hyperlegible | OFL 1.1 | https://www.brailleinstitute.org/freefont/ |
| JetBrains Mono        | OFL 1.1 | https://github.com/JetBrains/JetBrainsMono |

`applyThemeDocument` writes `@layer theme` rules for `[data-theme-mode='light']` and `[data-theme-mode='dark']`. It copies the active mode onto `html`, because Backstage sets `data-theme-mode` on `body`. `--bui-font-regular`, `--bui-font-monospace`, `--bui-font-size-*`, `--bui-radius-*`, and `--bui-space` cover type, corners, and density. Sidebar and header colors that MUI paints outside a layer use `!important` inside `@layer theme`.

Preset palettes (accent, background, surface, text, sidebar, sidebar text), all MIT, no logos:

| preset       | inspired by  | source                                            | note                                         |
| ------------ | ------------ | ------------------------------------------------- | -------------------------------------------- |
| GitHub       | GitHub       | https://github.com/primer/primitives              |                                              |
| One Dark Pro | One Dark Pro | https://github.com/Binaryify/OneDark-Pro          | light derivado / derived from Atom One Light |
| Dracula      | Dracula      | https://github.com/dracula/visual-studio-code     | original light, not Dracula Pro              |
| Tokyo Night  | Tokyo Night  | https://github.com/enkia/tokyo-night-vscode-theme | Day + Night                                  |
| Catppuccin   | Catppuccin   | https://github.com/catppuccin/palette             | Latte + Mocha, palette v1.8.0                |
| Nord         | Nord         | https://github.com/nordtheme/nord                 | light derivado / derived from Snow Storm     |
| Gruvbox      | Gruvbox      | https://github.com/jdinhify/vscode-theme-gruvbox  | original palette by morhetz                  |
