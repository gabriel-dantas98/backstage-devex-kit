# Platform Bots

A guest can chat with a bot, inspect activity and bot information, and navigate the workspace by keyboard.

## Sub-features

- `chat` exercises send, activity, reactions and creation.
- `keyboard` switches bots and closes panels.
- `avatars` covers presets, send states and reduced motion.
- `rich content` renders Markdown, media, charts and generated cards.
- `accessibility` checks light and dark themes.

## How to get to it (user POV)

Open `http://localhost:3000/platform-bots`, choose **Enter**, select Deploy and send `ping` from **Mensagem**. The bot name opens its information panel.

## Driving it with Playwright

Preconditions: Chromium installed, ports 3000 and 7007 free, evidence directory initialized. Start with the seeded in-memory backend.

- **Run all journeys.** Run `record bots env CI=true PLAYWRIGHT_HTML_OPEN=never PLAYWRIGHT_HTML_OUTPUT_DIR="$proof/bots-report" yarn playwright test -c playwright.bots.config.ts --trace on --output "$proof/bots"`. Inspect recorded actions and assertions.
- **Observe the chat.** Expect `bot-deploy-bot`, `activity-stream`, the reply containing `Registrei o pedido`, a pressed reaction and the details in `bot-info-panel`. Creating Auditor opens its empty chat.
- **Inspect avatars and content.** Check the Deploy avatar changes from idle to thinking to responding and back. With reduced motion, inspect the static frame. Select a preset by keyboard during bot creation. Check the seeded video has no autoplay and the cost chart opens alongside the other rich messages.
- **Check keyboard and accessibility.** Confirm keyboard selection of Custo, Escape closing the artifact and creation dialogs, and zero serious or critical axe findings in both themes.

- **Check cluster isolation.** Run `clusterProvider.test.ts` and the Playwright HTTP fixture in `platform-bots.spec.ts`. Verify a single namespaced agent, no seeded IDs or create button, empty inventory and a failed discovery. Inspect tool duration, token counts, first text latency, the chart data table and preference persistence after reload. Label injected Kubernetes, AG-UI or browser responses as simulations.
- **Verify real infrastructure separately.** When the local cluster is available, compare the Agent names in the two configured namespaces with the authenticated workspace. Discovery alone must keep the composer read-only. A live chat needs a compatible AG-UI adapter. Never infer token counts from text length.

## Gotchas

- The dev backend simulates replies. Capture the send and its returned result. Do not claim a real agent executed an operation. If the seed is missing, report which bot or artifact was absent.
