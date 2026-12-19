# @devex-kit/backstage-plugin-platform-bots-backend

Dev backend for Platform Bots. Guest auth, Backstage sqlite `:memory:` for the app, and an in-memory `PlatformBotsStore` for bots.

`yarn start-backend` from the repo root. Routes under `/api/platform-bots`:

- `GET /health` (unauthenticated)
- `GET /kagent` — dev cluster status (unconfigured until `yarn dev:cluster up`)
- `GET /bots`, `POST /bots`, `GET /bots/:id`, `POST /bots/:id/read`
- `GET|POST /bots/:id/messages`, `POST /bots/:id/messages/:messageId/reactions`
- `GET /bots/:id/memory?q=`, `DELETE /bots/:id/memory/:memoryId`
- `GET /bots/:id/routines`, `PATCH /bots/:id/routines/:routineId`
- `GET /bots/:id/connections`

## Runtime selection

With no cluster or AG-UI settings, the development store in `src/store.ts` serves deterministic demo replies and local media. A host may explicitly inject its own `BotsProvider`. In the built-in cluster mode, configuring Kubernetes cluster locators, `platformBots.clusterName` or an AG-UI gateway disables the demo store.

The default cluster name is `dev`. Configure a static Backstage Kubernetes cluster with its read-only service account and CA. The backend reads pods, Agents and Harnesses in `kagent` and `platform-bots`. It uses the preferred version advertised at `/apis/api.kagent.dev`. The workspace includes only Agents, keyed by namespace and name. Each message rechecks membership. An empty inventory stays empty and failed discovery returns 503. Creating bots, mock reactions and local memory changes are unavailable in this mode.

## Optional AG-UI gateway

Add these settings to the backend configuration only when a compatible gateway exists.

```yaml
platformBots:
  clusterName: dev
  agUi:
    baseUrl: http://127.0.0.1:7045/ag-ui
```

The URL above is an example loopback endpoint. For remote gateways use HTTPS. The backend posts one `RunAgentInput` per text request to `<baseUrl>/<namespace>/<agent>`. The gateway must implement this adapter contract. The kagent controller's A2A endpoint alone does not supply it. Without a gateway, the inventory is read-only. Kubernetes credentials stay with the Kubernetes client. No browser credentials or provider API keys are forwarded. Only enable this development integration for users authorized to access the entire configured inventory and gateway. Enforce identity and agent-specific authorization before production deployment.

Each send is a separate run. The gateway returns SSE with a matching run and thread ID on `RUN_FINISHED`. The backend consumes at most 1 MiB in 60 seconds and sends one completed reply to the browser. History stays in the current tab until reload. Truncated streams and `RUN_ERROR` fail the request. No tool arguments, tool result payloads or private reasoning are shown. The tool list pairs `TOOL_CALL_START` with `TOOL_CALL_RESULT` by ID.

`RUN_FINISHED.usage[]` supplies input, output and total tokens. Partial usage leaves unknown counts blank. TTFT measures the time from the gateway request to the first nonempty text delta observed by the backend. Tokens per second uses output tokens divided by total elapsed time, including tool calls. These measurements include gateway latency and buffering. The **Métricas** toggle uses Backstage StorageApi per identity.

To render an artifact, send a `STATE_SNAPSHOT` with a snapshot shaped like this example.

```json
{
  "artifacts": [
    {
      "id": "pods",
      "title": "Pods por namespace",
      "kind": "bar",
      "summary": "Pods disponíveis",
      "rows": [
        { "label": "API", "value": 14 },
        { "label": "Worker", "value": 6 }
      ]
    }
  ]
}
```

The latest snapshot replaces previous artifacts. The adapter accepts up to eight bar or line charts, each with at most 100 numeric rows. The UI Kit Chart renders both a graph and an accessible table. Unknown types are skipped.

In the demo, Deploy recognizes `Investigue a falha de ...` or a line starting with
`Log:`. The first log line is checked locally for `401 Unauthorized` or
`ETIMEDOUT`. Other evidence yields a request for more information. The report
is a simulation. No CI service is queried and no action is executed.
