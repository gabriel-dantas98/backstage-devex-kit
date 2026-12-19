# @devex-kit/backstage-plugin-platform-bots

Platform Bots workspace inside Backstage: a team of platform bots, one chat at a time.

[Cluster inventory and AG-UI configuration](../platform-bots-backend/README.md) covers discovery, chat, tool calls and chart snapshots. A configured cluster has a read-only inventory until an AG-UI gateway is configured. Use **Métricas** to show or hide per-reply usage, timings and tool calls. Click a chart to open its graph and data table.

The standalone demo includes the following examples.

- Sidebar with groups, role, presence and unread.
- Chat with a simulated stream, attachments, reactions, and rich A2A parts (markdown, media, declarative UI).
- Activity in plain language (`Pesquisando`, `Criou o relatório`) with expandable details.
- Info panel (instructions, model, tools, memory, routines, connections) opened from the bot name.
- Artifact preview and a create-bot dialog.

Dev: `yarn start:bots` plus `yarn start-backend`. Guest auth, click **Enter**, then `/platform-bots`.

`yarn dev:cluster up` (repo root) installs kagent on local k3d. The dev app then shows a status line and `GET /api/platform-bots/kagent` lists Agents and Harnesses. Without the cluster the line says it is not configured. Chat replies stay on the in-memory provider.

The HTTP client lives in `src/api/PlatformBotsClient.ts`. Swap that class when a real bot runtime replaces the in-memory dev backend. Replies are complete payloads; the UI reveals them as a stream.

Rendering of markdown, media, charts and declarative UI comes from `@devex-kit/backstage-plugin-ui-kit`. This plugin only maps kagent 1.0 A2A parts onto those blocks.

## Message parts

kagent 1.0.1 (chart pinned in the SRE Day cluster, CRDs `api.kagent.dev/v1alpha3`) speaks A2A 1.0 JSON-RPC `SendMessage` with header `A2A-Version: 1.0`. Parts are the `lf.a2a.v1.Part` oneof. There is no `kind` field. A2A 0.3 `message/send` is not this protocol.

| field                               | meaning                                                                                                                                                                                                                                                                                       |
| ----------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `text`                              | Answer, rendered as markdown. Skipped when `metadata["kagent.dev/a2a/part-type"]` is set. `kagent.dev/a2a/thought: true` is reasoning.                                                                                                                                                        |
| `url`                               | File by URL. `media/…` is a file this backend serves. Other URLs must be `http` or `https`.                                                                                                                                                                                                   |
| `raw`                               | File bytes, standard base64. `rawMediaSrc` turns gif, png, jpeg, webp, avif, mp4, webm, ogg, and the audio types into a data URL. `image/svg+xml` and `text/html` are refused.                                                                                                                |
| `data`                              | JSON. `kagent.dev/a2a/part-type` of `function_call`, `function_response`, `executable_code` or `code_execution_result` is tool traffic (shown, never run). `executable_code` renders `data.code` as text. A value `{ "type": "ui", "version": 1, "root": … }` is the UI spec from the UI kit. |
| `mediaType`, `filename`             | Proto `media_type` / `filename`, on any part.                                                                                                                                                                                                                                                 |
| `metadata["devex-kit/artifact-id"]` | Points at a `ChatArtifact` for the side panel. kagent artifacts own their parts; the proto has no back-pointer, so this key is ours.                                                                                                                                                          |
| `metadata["devex-kit/alt"]`         | Alt text.                                                                                                                                                                                                                                                                                     |
| `metadata["devex-kit/captions"]`    | WebVTT URL (`media/rollout.vtt` in the mock).                                                                                                                                                                                                                                                 |

Demo fixtures (no external URL): `plugins/platform-bots-backend/dev/assets/rollout.gif`, `rollout.mp4`, `rollout.vtt`, served at `/api/platform-bots/media/:name`.

```json
{
  "text": "Plano do promote 1842",
  "parts": [
    {
      "text": "**Plano**\n\n| Check | Estado |\n| --- | --- |\n| Pipeline | verde |"
    },
    {
      "url": "media/rollout.gif",
      "mediaType": "image/gif",
      "filename": "rollout.gif",
      "metadata": { "devex-kit/alt": "GIF do rollout do payments-api" }
    },
    {
      "mediaType": "video/mp4",
      "filename": "rollout.mp4",
      "metadata": {
        "devex-kit/artifact-id": "art-rollout-mp4",
        "devex-kit/alt": "Vídeo curto do rollout"
      }
    },
    {
      "data": {
        "name": "k8s_get_resources",
        "args": { "namespace": "demo-agente" }
      },
      "metadata": { "kagent.dev/a2a/part-type": "function_call" }
    },
    {
      "data": {
        "type": "ui",
        "version": 1,
        "root": {
          "type": "card",
          "title": "Confirmar promote",
          "children": [
            {
              "type": "button",
              "label": "Pedir ok do owner",
              "action": {
                "type": "deploy.request_approval",
                "payload": { "build": "1842" }
              }
            }
          ]
        }
      }
    }
  ]
}
```

A button action is posted back as `{ text, action: { type, payload } }` and stored as a data part. The mock does not execute it. The UI spec itself is documented in the UI kit README.
