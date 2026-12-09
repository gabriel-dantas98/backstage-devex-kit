# @devex-kit/backstage-plugin-theme-customizer

Per-user theme customizer, in the spirit of Slack's theme settings. Pick a preset or a custom palette, font, radius, and density. The app updates while you edit. Save stores the choice with Backstage `StorageApi` (`storageApiRef`).

The controls themselves live in `@devex-kit/backstage-plugin-ui-kit` (`ColorSwatchPicker`, `FontPicker`, `ThemePreviewCard`, `ContrastBadge`, contrast math, the share-string codec, and `applyThemeDocument`). This plugin only composes them and persists the result.

## Route

`/theme-customizer`, with a **Theme** item in the sidebar.

Dev app: from the repo root, `yarn start` (the ui-kit dev app mounts this plugin). Guest auth: click **Enter**.

## What gets saved

`storageApiRef.forBucket('theme-customizer').set('preferences', theme)`.

When `@backstage/plugin-user-settings` replaces `StorageApi`, that bucket is stored per user on the user-settings backend. Otherwise Backstage `WebStorage` writes `localStorage['/theme-customizer/preferences']`. Importing the plugin calls `installThemeBoot()`, which reads that key and applies the theme before React renders.

## Share string

Twelve hex colors (light palette, then dark), then font, scale, radius, density:

```text
#1164a3,#ffffff,#f8f8f8,#1d1c1d,#3f0e40,#ffffff,#7ec8ea,#1a1d21,#222529,#e8e8e8,#3f0e40,#ffffff,inter,md,md,comfortable
```

A 6-color string updates the palette you are editing. A JSON object of the theme is accepted too. Invalid input is rejected by zod and not applied.

## Accessibility

Each palette shows text/background, text/surface, accent/background, and sidebar contrast. Ratios under 4.5:1 warn. Saving under 3:1 is blocked until the confirmation switch is on. Controls are buttons, radios, and native color inputs. Motion is disabled under `prefers-reduced-motion`.
