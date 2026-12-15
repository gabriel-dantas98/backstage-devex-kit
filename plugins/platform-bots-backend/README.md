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

Chat replies are deterministic mocks from `src/reply.ts`. `name` and `role` are capped at 80 characters, `instructions` at 4000.

The router talks to a `BotsProvider` (`src/provider.ts`). The default is the in-memory store. Do not ship that store.

**Before production:** require Backstage credentials on every route except `/health` (`httpRouter.addAuthPolicy` is only open for health today) and authorize with the permission framework. Guest auth is a dev convenience.

**Cluster, this package:** `GET /kagent` reads the Backstage kubernetes cluster named `dev` (`app-config.cluster.yaml`, service account from `yarn dev:cluster up`) and lists `api.kagent.dev` Agents and Harnesses in `kagent` and `platform-bots`. The dev app loads the kubernetes and catalog backends only when `K8S_CLUSTER_URL` is set.

**Next runtime, not this package yet:** a `KagentProvider` for **kagent 1.0** (`api.kagent.dev/v1alpha3`). An Agent points at an AgentTemplate (`systemPrompt`, `modelConfig`, `tools`). A tool binding is either `mcp` (MCP server) or `subAgent` (another AgentTemplate compiled into the parent's runtime, not an A2A hop). `namespace` on a binding is the only namespace that reference may use; omit it to stay in the agent's namespace. The cluster is a Backstage Kubernetes cluster (`kubernetes.clusterLocatorMethods`, auth via `@backstage/plugin-kubernetes-node`). Talking to the agent itself is A2A at `/agents/{namespace}/{name}`; those deltas fold into `BotTurnEvent` / `SendMessageResponse`. Memory stays per agent.

In the demo, Deploy recognizes `Investigue a falha de ...` or a line starting with
`Log:`. The first log line is checked locally for `401 Unauthorized` or
`ETIMEDOUT`. Other evidence yields a request for more information. The report
is a simulation. No CI service is queried and no action is executed.
