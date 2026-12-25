# @devex-kit/backstage-plugin-ui-kit

Frontend plugin for the developer hub, UI Showcase, pipelines page and Home widget. Add it to your Backstage app's dependencies for feature discovery or use the default export with `createApp`.

Start the dev app with `yarn dev` at the repository root, sign in as a guest and visit `/ui-kit/service`. Use `?view=logs` to share a panel or `/ui-kit/showcase?example=trace` to share an example. Local draft content stays out of URLs and resets on page exit.

`BotAvatarArt` lives in `@devex-kit/backstage-plugin-ui-kit-react` (role `web-library`) so other frontend plugins can import it. This package re-exports it. Regenerate with `yarn avatars:generate`.

Dev app: `yarn start` at the repo root (frontend :3000; `yarn start-backend` provides guest auth on :7007).

## Personal catalog reports (experiment)

Run `yarn dev`, open [Developer home with reports](http://localhost:3000/?reports=1) and sign in. The regular home stays unchanged. Select a suggestion or enter `Serviços em produção por equipe`, then choose **Generate report** and **Pin to home**. Reopen the experimental URL to see saved reports. **Refresh** queries the catalog again. **Remove** deletes a saved definition.

The in-browser agent accepts components or services, an optional production filter and a grouping by owner, type or lifecycle. It uses AG-UI run events and a validated state snapshot. **Catalog overview** generates three local examples. An optional [OpenRouter backend](../ui-kit-backend/README.md#optional-report-planning) can plan up to three charts, tables or totals in a single request. Select **Use OpenRouter Free** before submitting free text. Example buttons always run locally. Keep secrets and private details out of prompts. Counts cover the selected catalog facet visible to the current identity. StorageApi holds up to six definitions keyed by the Backstage user reference. The host determines synchronization across devices. Local guest sessions in one browser profile share a guest identity.

## Replace Backstage pages

The [integrated app](../theme-customizer/dev/index.tsx) uses the new frontend system. Start with the host's Home and Catalog plugins and register the overridden versions once. This follows the [Backstage reference app](https://github.com/backstage/backstage/blob/master/packages/app/src/App.tsx) pattern for extension overrides.

```tsx
import { createApp } from '@backstage/frontend-defaults';
import homePlugin from '@backstage/plugin-home/alpha';
import catalogPlugin from '@backstage/plugin-catalog/alpha';
import uiKitPlugin, {
  devexNavigation,
  devexPages,
  devexEntityHeader,
  devexStarterPages,
} from '@devex-kit/backstage-plugin-ui-kit';

const home = homePlugin.withOverrides({
  extensions: [
    homePlugin.getExtension('page:home').override({ params: devexPages.home }),
  ],
});
const catalog = catalogPlugin.withOverrides({
  extensions: [
    catalogPlugin
      .getExtension('page:catalog/entity')
      .override({ params: { noHeader: true } }),
    catalogPlugin
      .getExtension('page:catalog')
      .override({ params: devexPages.catalog }),
    catalogPlugin
      .getExtension('entity-content:catalog/overview')
      .override({ params: devexPages.overview }),
  ],
});

const app = createApp({
  features: [
    uiKitPlugin,
    home,
    catalog,
    devexNavigation,
    devexEntityHeader,
    devexStarterPages,
    // Keep your other plugins and authentication features here.
  ],
});
```

The sample assumes standard `/catalog` and `/catalog/:namespace/:kind/:name` paths and an existing catalog backend. It replaces the content of `page:home` and `page:catalog` and preserves the catalog route refs, tabs and native YAML inspector. The supplied Home renders the signed-in user's services, the feed and the developer tools. Use the original Home extension if your host needs its configurable widget layout. The integrated sample also registers Platform Bots and Theme Customizer for the shortcuts on Home.

`devexStarterPages` adds `/home` as an alias of `/` and a local generator at `/create`. Omit this module when Scaffolder or another plugin already owns those paths. The generator produces draft files only. It never submits a task.

Register the [UI Kit backend](../ui-kit-backend/README.md) to display connected service panels. Annotate the catalog entity with `devex-kit.io/service-id` matching a configured service ID. The backend must also grant the current user access. The `payments-api` demo uses an explicit `devex-kit.io/demo` annotation for the sample chart.

## Build another status view

The status engine is pure TypeScript. Define the domain once, then use its
summary in a dashboard, widget or filter bar. For example, a service check view
can share the same controls as the pipeline table.

```tsx
import { useState } from 'react';
import {
  createStatusEngine,
  StatusFilters,
} from '@devex-kit/backstage-plugin-ui-kit-react';

type Check = { name: string; ok: boolean };
type State = 'healthy' | 'down';

const checks = createStatusEngine<Check, State>({
  statuses: {
    down: { label: 'Unavailable', tone: 'danger' },
    healthy: { label: 'Healthy', tone: 'success' },
  },
  statusOf: check => (check.ok ? 'healthy' : 'down'),
  searchText: check => check.name,
});

export function Services({ items, query }: { items: Check[]; query: string }) {
  const [selected, select] = useState<State | null>(null);
  const matches = checks.search(items, query);
  return (
    <>
      <StatusFilters
        summary={checks.summarize(matches)}
        value={selected}
        onChange={select}
      />
      <ul>
        {checks.filter(matches, selected).map(item => (
          <li key={item.name}>{item.name}</li>
        ))}
      </ul>
    </>
  );
}
```

Count the search matches before filtering by status and paginating. A null
selection shows all matches. The pipeline widget prioritizes failures, running,
queued and canceled runs in that order. Only a nonempty set of successes is green.

## Connect a failure to a bot

Use `<CicdTable runs={runs} onInvestigate={openInvestigation} />` to receive the
selected failed run. Omit the callback to hide the action. Pass `[]` for an
empty data source.

## Connect your CI provider

The Pipelines page, the Home feed and the Home widget read one Utility API.
It returns labelled sample runs until the host replaces it. Register a module
with the same extension name:

```tsx
import {
  ApiBlueprint,
  createFrontendModule,
  discoveryApiRef,
  fetchApiRef,
} from '@backstage/frontend-plugin-api';
import { pipelinesApiRef } from '@devex-kit/backstage-plugin-ui-kit-react';

export const ciModule = createFrontendModule({
  pluginId: 'ui-kit',
  extensions: [
    ApiBlueprint.make({
      name: 'pipelines',
      params: defineParams =>
        defineParams({
          api: pipelinesApiRef,
          deps: { discovery: discoveryApiRef, fetchApi: fetchApiRef },
          factory: ({ discovery, fetchApi }) => ({
            async listRuns({ signal }) {
              const base = await discovery.getBaseUrl('my-ci');
              const response = await fetchApi.fetch(`${base}/runs`, { signal });
              if (!response.ok) throw new Error('Pipeline request failed');
              return { runs: await response.json() };
            },
          }),
        }),
    }),
  ],
});
```

`my-ci` is your own backend plugin. Keep provider tokens there and return only
runs the signed-in user may read. A failed request shows an error with a retry.
It never falls back to sample data. Set `entityRef` on each run to show its
failures to the team that owns the component.

## Add a source to the Home feed

Developer home sorts feed items into **Needs you**, **Changed in your services**
and **Across engineering**. Register one extension from any plugin to add a
source. UI Kit does not change.

```tsx
import { createFrontendPlugin } from '@backstage/frontend-plugin-api';
import { FeedSourceBlueprint } from '@devex-kit/backstage-plugin-ui-kit-react';
import { deploysApiRef } from './api';

const deploysSource = FeedSourceBlueprint.make({
  params: {
    source: {
      id: 'deploys',
      title: 'Deploys',
      async load({ apis, signal, ownedEntityRefs }) {
        const waiting = await apis
          .get(deploysApiRef)!
          .listWaiting({ entityRefs: ownedEntityRefs, signal });
        return {
          items: waiting.map(deploy => ({
            id: deploy.id,
            title: `${deploy.name} is waiting for approval`,
            audience: { type: 'entity', entityRef: deploy.entityRef },
            needsAction: true,
            occurredAt: deploy.requestedAt,
            action: { label: 'Review deploy', href: `/deploys/${deploy.id}` },
          })),
        };
      },
    },
  },
});

export default createFrontendPlugin({
  pluginId: 'deploys',
  extensions: [deploysSource],
});
```

- `entity` items reach the owning team and people who starred the component. `needsAction` puts them in **Needs you** for the owning team only.
- `user` items always go to **Needs you** and need a `reason`. Return them only for the signed-in user.
- `everyone` items go to **Across engineering**.
- `href` accepts a path in the portal or an http(s) or mailto URL. An item with any other link appears without its action.
- A source has 10 seconds. A failure names the source and offers a retry without hiding the others.

UI Kit includes three sources. Pipeline failures ask for action on `main` and
`master` unless `branches` says otherwise. Catalog problems cover orphaned and
failing components. Announcements come from configuration, which every browser
can read, so keep secrets out of it:

```yaml
app:
  extensions:
    - feed-source:ui-kit/pipelines:
        config:
          branches: [main, release]
    - feed-source:ui-kit/announcements:
        config:
          items:
            - title: Node 22 leaves internal support in January
              href: https://example.com/node-24
              publishedAt: '2026-12-23T12:00:00Z'
              expiresAt: '2027-01-31T00:00:00Z'
```

Set a source to `false` to remove it, such as `feed-source:ui-kit/catalog: false`.

The bundled page uses the optional `bots` route. Register both plugins in the
host app and call `bind(uiKit.externalRoutes, { bots: platformBots.routes.root })`
in `createApp`'s `bindRoutes` callback, as shown in [the integrated dev app](../theme-customizer/dev/index.tsx).
The page targets `deploy-bot` and sends a `BotDraft` through navigation state.
Review and edit the draft before sending. Never include secrets or raw logs
in `evidence`. Browser history state is not a secret store.
For use inside another plugin, import blocks and types from [UI Kit React](../ui-kit-react/README.md). The original component exports remain available to existing applications. See the [registry guide](../../docs/registry.md) to copy the blocks into your own application.

| route               | block                                                          |
| ------------------- | -------------------------------------------------------------- |
| `/ui-kit/service`   | Service overview, delivery, incident investigation and catalog |
| `/ui-kit/showcase`  | Searchable component previews and TSX                          |
| `/ui-kit/theme`     | Theme controls                                                 |
| `/ui-kit/pipelines` | CI/CD table                                                    |
| `/ui-kit/rich`      | Markdown, media, stat, data table, chart, declarative UI       |

## Blocks

- `MarkdownView` — GFM (`react-markdown` + `remark-gfm`). Raw HTML is skipped (`skipHtml`, no `rehype-raw`). `sanitizeHref` keeps only `http`, `https` and `mailto`, and links open with `rel="noopener noreferrer"`.
- `MediaView` — `img` for images and GIFs (lazy, alt, max size). GIF playback waits when `prefers-reduced-motion: reduce`. `video` uses native controls, `playsInline`, and never autoplays. `sanitizeMediaSrc` rejects `javascript:` and `data:`. A `data:` URL is rendered only when `rawMediaSrc` built it for a raster, audio, or video type (`image/svg+xml` and `text/html` stay blocked).
- `Chart` — line, bar, area, pie via `recharts`. The plot is `aria-hidden`. A summary and a data table stay in the accessibility tree.
- `Stat` — KPI on a BUI card.
- `DataTable` — string columns and rows on the BUI table. The region scrolls horizontally.
- `GenerativeUi` — declarative UI. Pass `extensions` to add or replace a node type.

`react-markdown@10.1.0`, `remark-gfm@4.0.1`, `recharts@3.11.3` and `zod@4.6.7` are pinned.

## UI spec

```json
{
  "type": "ui",
  "version": 1,
  "root": {
    "type": "card",
    "title": "Deploy / FinOps",
    "children": [
      {
        "type": "grid",
        "columns": 3,
        "children": [
          {
            "type": "stat",
            "label": "Build",
            "value": "1842",
            "hint": "payments-api"
          },
          {
            "type": "stat",
            "label": "Cost",
            "value": "+18%",
            "tone": "warning"
          }
        ]
      },
      {
        "type": "chart",
        "kind": "bar",
        "title": "Daily cost",
        "summary": "payments-api cost this week, peak on Thursday.",
        "series": [{ "key": "usd", "label": "USD" }],
        "points": [{ "label": "Thu", "values": { "usd": 180 } }]
      },
      {
        "type": "table",
        "caption": "Services",
        "columns": ["Service", "Status"],
        "rows": [["payments-api", "ready"]]
      },
      {
        "type": "button",
        "label": "Ask the owner",
        "action": {
          "type": "deploy.request_approval",
          "payload": { "build": "1842" }
        }
      },
      {
        "type": "entityLink",
        "ref": "component:default/payments-api",
        "label": "payments-api"
      }
    ]
  }
}
```

Node types: `card`, `stack`, `grid`, `stat`, `table`, `badge`, `button`, `progress`, `alert`, `chart` (`line` | `bar` | `area` | `pie`), `entityLink`. Unknown or invalid nodes render a visible fallback. Button actions are `{ type, payload }` handed to `onAction`. Nothing is evaluated.

`entityLink.ref` is `kind:namespace/name`. A safe `href` (`http`/`https`) wins; otherwise the link is `/catalog/{namespace}/{kind}/{name}`.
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
