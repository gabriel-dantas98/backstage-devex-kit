# @devex-kit/backstage-plugin-platform-bots-backend

Dev backend for Platform Bots. Guest auth, Backstage sqlite `:memory:` for the app, and an in-memory `PlatformBotsStore` for bots.

`yarn start-backend` from the repo root. Routes under `/api/platform-bots`:

- `GET /health` (unauthenticated)
- `GET /bots`, `POST /bots`, `GET /bots/:id`, `POST /bots/:id/read`
- `GET|POST /bots/:id/messages`, `POST /bots/:id/messages/:messageId/reactions`
- `GET /bots/:id/memory?q=`, `DELETE /bots/:id/memory/:memoryId`
- `GET /bots/:id/routines`, `PATCH /bots/:id/routines/:routineId`
- `GET /bots/:id/connections`

Chat replies are deterministic mocks from `src/reply.ts`. `name` and `role` are capped at 80 characters, `instructions` at 4000.

The router talks to a `BotsProvider` (`src/provider.ts`). The default is the in-memory store. Do not ship that store.

**Before production:** require Backstage credentials on every route except `/health` (`httpRouter.addAuthPolicy` is only open for health today) and authorize with the permission framework. Guest auth is a dev convenience.

**Next runtime, not this package yet:** a `KagentProvider` that implements the same interface. Agents are kagent CRDs (`Agent` / `AgentTemplate`, `systemPrompt`, `modelConfig`, MCP `ToolBinding`s). The cluster comes from the Backstage Kubernetes plugin (`kubernetes.clusterLocatorMethods` in app-config, auth via `@backstage/plugin-kubernetes-node`). Chat turns stream over A2A at `/agents/{namespace}/{name}` and fold into the same `BotTurnEvent` / `SendMessageResponse` the UI already consumes. Memory stays per agent.
