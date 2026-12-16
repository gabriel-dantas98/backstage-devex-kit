# UI Kit, themes and investigations

The integrated theme-customizer app hosts UI Kit and Platform Bots. Guests can try shared components, save a theme and ask Deploy to investigate a failed pipeline.

## Sub-features

- `service` connects the payments service to logs, traces, code review, test results and deployment configuration.
- `showcase` pairs interactive examples from `plugins/ui-kit-react` with their usage snippets.
- `theme` previews and persists visual settings across routes.
- `pipelines` filters seeded CI/CD runs and opens an editable investigation draft via the host's bot route binding.

## How to get to it (user POV)

Run `yarn dev` for a manual session. Open `http://localhost:3000/ui-kit/service` and choose **Enter**. Use `/ui-kit/showcase` to browse the components. Visit `/theme-customizer` to change the theme and `/ui-kit/pipelines` for the investigation. Stop both servers before the automated run.

## Driving it with Playwright

Preconditions include installed Chromium, free ports 3000 and 7007, and the evidence directory from the skill.

- **Run the integrated suite once.** Run `record ui env CI=true PLAYWRIGHT_HTML_OPEN=never PLAYWRIGHT_HTML_OUTPUT_DIR="$proof/ui-report" yarn playwright test --trace on --output "$proof/ui"`. Review the three journeys in `e2e-tests/showcase.spec.ts` alongside the theme and pipeline traces. Exercise changed examples manually if the suite does not cover them.
- **Investigate latency.** On `/ui-kit/service`, choose **Inspect logs**, search for `504`, select the upstream timeout and choose **Open trace**. Check the timeout in trace `ea1d0c44`. Choose **Draft investigation** and confirm **Mensagem** contains `payments-api`, `production` and the trace ID. The bot URL must omit the trace ID.
- **Review on mobile.** At 390 × 844, open `/ui-kit/service?view=changes` and choose **Files changed** then **Split**. Check **Review tests** shows checkout retries. In **YAML**, enter `replicas: 4`. Switch to **Delivery** then **Deployment YAML** and verify the edit survives.
- **Browse and scaffold.** On `/ui-kit/showcase`, search for `icon pack`. Select **Icon pack**, check **Code** for `<IconGallery />` and return to **Preview** to search the icons. Follow **Developer hub** → **Service catalog** → **New service** → **Infrastructure**. Verify **Download YAML** offers `infrastructure-request.yaml`.
- **Check interaction.** Inspect service cards, grid, icons and tooltips with pointer and keyboard. Check for serious or critical accessibility findings, unreachable controls and clipped lines on narrow screens.
- **Save a theme.** Preview an accent and font, cancel a change, then save and reload. Check persistence on the pipelines page and verify the low-contrast warning requires confirmation. Check accessibility in both modes.
- **Filter pipelines.** Expect `1 - 5 of 7` and `api / build-and-test` initially. Search for `infra` to see `infra / plan` without the API row. Check startup warnings.
- **Investigate on mobile.** Clear the search and choose **Failed** then **Investigate**. Verify `9f8e7d6` is in **Mensagem** but absent from the URL and chat log. Choose **Enviar**, open `investigacao.md` and confirm `HTTP 401` and the commit. Switch to Custo and confirm the draft is empty.

## Gotchas

- YAML edits are local and downloading a scaffold provisions nothing. The examples, pipeline runs and investigation report use demo data. They do not verify a live cluster, CI provider or model. Check the registry separately for copied blocks and Home widget installation.
- The standalone bot suite uses a different frontend. Run it separately for changes to chat, avatars or shared rendering.
