# UI Kit, themes and investigations

The integrated portal starts on Developer home. Guests can find a service owner through the Backstage catalog, draft a new component, try shared UI blocks, save a theme and investigate a failed pipeline.

## Sub-features

- `portal` covers home, catalog search, native entity details, Scaffolder tasks and local YAML drafts.
- `service` connects the payments service to logs, traces, code review, test results and deployment configuration.
- `connected services` uses contracts from `plugins/ui-kit-common` to display read-only data authorized by `plugins/ui-kit-backend`.
- `showcase` pairs interactive examples from `plugins/ui-kit-react` with their usage snippets.
- `theme` previews and persists visual settings across routes.
- `pipelines` filters seeded CI/CD runs and opens an editable investigation draft via the host's bot route binding.

## How to get to it (user POV)

Run `yarn dev` for a manual session. Open `http://localhost:3000/` and choose **Enter**. Search for `payments-api` or open its demo at `/ui-kit/service`. Use `/ui-kit/showcase` to browse the components. Visit `/theme-customizer` to change the theme and `/ui-kit/pipelines` for the investigation. Stop both servers before the automated run.

## Driving it with configured services

- **Run backend tests.** Use `record sources env CI=true yarn workspace @devex-kit/backstage-plugin-ui-kit-backend test --watchAll=false`. Check the access rules and provider mappings before trying live endpoints.
- **Try a public source.** Start `yarn dev:github` on its own. As the development guest, visit `/ui-kit/service?service=devex-kit&view=changes`. Check the read-only service indicator and compare the PR with [#17](https://github.com/gabriel-dantas98/backstage-devex-kit/pull/17). Record network or rate-limit failures separately. Restart with `yarn dev` for local overrides.
- **Check the service boundary.** For a manual run, configure a test service under `developerHub.services` in `app-config.local.yaml` with a test identity in `allowedUsers`. Restart the backend. Sign in as that user and open `/ui-kit/service?service=<configured-id>`. Inspect `GET /api/ui-kit/services` in the app. Only permitted services should appear. Repeat as an unlisted user and verify that directly opening the link exposes no service data.
- **Compare source data.** Compare the connected view with a known response from each configured provider. Where available, follow a log entry into its trace and compare the trace ID and duration. Use a controlled upstream failure and confirm the affected view reports the failure without inserting example values. Keep credentials and sensitive response bodies out of screenshots, traces and logs. Identify which providers were exercised with fixtures and which were live.

## Driving it with Playwright

Preconditions include installed Chromium, free ports 3000 and 7007, and the evidence directory from the skill.

- **Run the integrated suite once.** Run `record ui env CI=true PLAYWRIGHT_HTML_OPEN=never PLAYWRIGHT_HTML_OUTPUT_DIR="$proof/ui-report" yarn playwright test --trace on --output "$proof/ui"`. Review `e2e-tests/demo.spec.ts`, `e2e-tests/portal.spec.ts`, `e2e-tests/connected.spec.ts` and `e2e-tests/showcase.spec.ts` alongside the theme and pipeline traces. Exercise changed examples manually if the suite does not cover them.
- **Navigate the portal.** At `/` and `/home`, check the **Developer home** heading. The theme editor appears at `/theme-customizer` only. Search for `payments-api`, check the query reaches `/catalog`, switch between list and grid, and open the component. Compare the entity header and overview with `dev/catalog/entities.yaml` for the owner, lifecycle and system. The development catalog should work without the local Kubernetes cluster.
- **Run a template.** Open **Create component**, choose the descriptor template and use `refunds-api` and `team-payments`. Check **Verified team**, then find the same ID in **Tasks** after reload. Open **Template Editor**.
- **Check native pages.** Verify My Group against the Guest membership, API Definition, Explore tools and Settings tabs. Simulate a failed radar response and confirm no example data replaces the error.
- **Create a draft.** From Create choose **Download YAML**. On `/draft`, change the service name and verify the catalog and infrastructure YAML downloads contain the new name. Confirm no live infrastructure changes.
- **Test isolated failures.** The connected suite intercepts the UI Kit API. Verify the simulated Argo CD error clears on refresh while other data remains available. Follow the log into its trace and check that an inaccessible service URL shows an error without the demo. These checks use fixtures even if a live service is configured.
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
