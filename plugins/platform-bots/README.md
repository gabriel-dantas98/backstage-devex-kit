# @devex-kit/backstage-plugin-platform-bots

Platform Bots workspace inside Backstage: a team of platform bots, one chat at a time.

- Sidebar with groups, role, presence and unread.
- Chat with a simulated stream, attachments and reactions.
- Activity in plain language (`Pesquisando`, `Criou o relatório`) with expandable details.
- Info panel (instructions, model, tools, memory, routines, connections) opened from the bot name.
- Artifact preview and a create-bot dialog.

Dev: `yarn start:bots` plus `yarn start-backend`. Guest auth, click **Enter**, then `/platform-bots`.

The HTTP client lives in `src/api/PlatformBotsClient.ts`. Swap that class when a real bot runtime replaces the in-memory dev backend. Replies are complete payloads; the UI reveals them as a stream.
