# @devex-kit/backstage-plugin-platform-bots-backend

Dev backend for Platform Bots. Guest auth, Backstage sqlite `:memory:` for the app, and an in-memory store for bots (not a real runtime).

`yarn start-backend` from the repo root. Routes under `/api/platform-bots`:

- `GET /health`
- `GET /bots`, `POST /bots`, `GET /bots/:id`, `POST /bots/:id/read`
- `GET|POST /bots/:id/messages`, `POST /bots/:id/messages/:messageId/reactions`
- `GET /bots/:id/memory?q=`, `DELETE /bots/:id/memory/:memoryId`
- `GET /bots/:id/routines`, `PATCH /bots/:id/routines/:routineId`
- `GET /bots/:id/connections`

Chat replies are deterministic mocks from `src/reply.ts`.
