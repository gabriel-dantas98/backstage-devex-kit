# @devex-kit/backstage-plugin-theme-customizer

Per-user theme customizer, in the spirit of Slack's theme settings. Pick a preset or a custom palette, font, radius, and density. The app updates while you edit. Save stores the choice with Backstage `StorageApi` (`storageApiRef`).

The controls themselves live in `@devex-kit/backstage-plugin-ui-kit` (`ColorSwatchPicker`, `FontPicker`, `ThemePreviewCard`, `ContrastBadge`, contrast math, the share-string codec, and `applyThemeDocument`). This plugin only composes them and persists the result.

## Route

`/theme-customizer`, with a **Theme** item in the sidebar.

Run `yarn dev` from the repo root. Choose **Enter** and open **Theme** from the sidebar. The plugin leaves the host home page at `/` intact.

## What gets saved

`storageApiRef.forBucket('theme-customizer').set('preferences', theme)`.

When `@backstage/plugin-user-settings` replaces `StorageApi`, a signed-in `UserSettingsStorage.set` stores the bucket on the user-settings backend and does not write the localStorage fallback. Every save and every present snapshot also mirrors the theme into a per-user boot key. Any `user:<namespace>/guest` identity, including the dev guest `user:development/guest` and `user:default/guest`, uses `localStorage['/theme-customizer/preferences']`. A signed-in user uses `localStorage['<userEntityRef>/theme-customizer/preferences']`, and this tab remembers that ref in `sessionStorage['devex-kit-theme-user']`. `installThemeBoot()` reads only that user's key. `IdentityApi` has no change stream, so the ref is read again when the tab is focused or becomes visible. A snapshot that is missing or fails the schema deletes that user's key and the `#devex-kit-theme` element. Reset deletes the bucket and the mirror.

## Share string

Twelve hex colors (light palette, then dark), then font, scale, radius, density:

```text
#0969da,#ffffff,#f6f8fa,#1f2328,#f6f8fa,#1f2328,#4493f8,#0d1117,#151b23,#f0f6fc,#010409,#f0f6fc,inter,md,md,comfortable
```

A 6-color string updates the palette you are editing. A JSON object of the theme is accepted too (`#RRGGBB` is normalized). `presetId` is `^[a-z0-9-]{1,64}$`. Input longer than 2048 characters is rejected. Invalid input is not applied.

## Presets

Backstage and High contrast, plus MIT editor themes. The picker says `Inspired by X (MIT)`. A light palette we derived is marked `Light derivado / derived`. Credits and sources are in the ui-kit README. No logos or trademarks.

## Fonts

Loaded for the selected family only. SIL Open Font License 1.1: Inter (https://github.com/rsms/inter), IBM Plex Sans (https://github.com/IBM/plex), Atkinson Hyperlegible (https://www.brailleinstitute.org/freefont/), JetBrains Mono (https://github.com/JetBrains/JetBrainsMono).

## Accessibility

Each palette shows text/background, text/surface, accent/background, accent/surface, secondary/surface, and sidebar contrast. Secondary text is the strongest mute of the text color (at most 38% toward the background) that stays at least 4.5:1 on both background and surface. Ratios under 4.5:1 warn. Saving under 3:1 is blocked until the confirmation switch is on. Badges say Pass, Warn, or Fail in addition to color. Controls are buttons, radios, and native color inputs. Motion is disabled under `prefers-reduced-motion`.
