# @devex-kit/backstage-plugin-platform-bots

Platform Bots workspace inside Backstage: a team of platform bots, one chat at a time.

- Sidebar with groups, role, presence and unread.
- Chat with a simulated stream, attachments and reactions.
- Activity in plain language (`Pesquisando`, `Criou o relatório`) with expandable details.
- Info panel (instructions, model, tools, memory, routines, connections) opened from the bot name.
- Artifact preview and a create-bot dialog.

Dev: `yarn start:bots` plus `yarn start-backend`. Guest auth, click **Enter**, then `/platform-bots`.

`yarn dev:cluster up` (repo root) installs kagent on local k3d. The dev app then shows a status line and `GET /api/platform-bots/kagent` lists Agents and Harnesses. Without the cluster the line says it is not configured. Chat replies stay on the in-memory provider.

The HTTP client lives in `src/api/PlatformBotsClient.ts`. Swap that class when a real bot runtime replaces the in-memory dev backend. Replies are complete payloads; the UI reveals them as a stream.
