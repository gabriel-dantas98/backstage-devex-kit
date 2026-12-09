---
'@devex-kit/backstage-plugin-platform-bots': major
'@devex-kit/backstage-plugin-platform-bots-backend': minor
'@devex-kit/backstage-plugin-platform-bots-common': minor
---

Platform Bots workspace: grouped bot sidebar, chat with a simulated stream, readable activity, info panel (instructions, model, tools, memory, routines, connections), artifacts and bot creation. The dev backend is still an in-memory mock behind `BotsProvider`.

BREAKING: removed the `BotsList` export from `@devex-kit/backstage-plugin-platform-bots`. The plugin page is the chat workspace; the table component is gone.
