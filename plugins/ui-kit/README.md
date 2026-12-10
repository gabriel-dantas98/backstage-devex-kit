# @devex-kit/backstage-plugin-ui-kit

UI kit for Backstage built on `@backstage/ui` (React Aria + `--bui-*` tokens, no Tailwind).

Blocks live in `src/blocks/*`. They are plain relative-import files so they can be shipped both as an npm package and as a shadcn-style registry (`/registry.json` at the repo root).

Dev app: `yarn start` at the repo root (frontend :3000; `yarn start-backend` provides guest auth on :7007).

| route               | block                                                    |
| ------------------- | -------------------------------------------------------- |
| `/ui-kit/pipelines` | CI/CD table                                              |
| `/ui-kit/rich`      | Markdown, media, stat, data table, chart, declarative UI |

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
