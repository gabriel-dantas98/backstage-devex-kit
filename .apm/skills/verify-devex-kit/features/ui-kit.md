# UI Kit pipelines

A guest opens the pipelines page and filters the seeded CI/CD runs.

## Sub-features

- `page` loads the registered extension.
- `filter` changes the visible runs.

## How to get to it (user POV)

Open `http://localhost:3000/ui-kit/pipelines`, choose **Enter** and use the search box.

## Driving it with Playwright

Preconditions: Chromium installed, ports 3000 and 7007 free, evidence directory initialized.

- **Open and filter.** Run `record pipelines env CI=true PLAYWRIGHT_HTML_OPEN=never PLAYWRIGHT_HTML_OUTPUT_DIR="$proof/pipelines-report" yarn playwright test e2e-tests/ui-kit.spec.ts --trace on --output "$proof/pipelines"`. Inspect the trace before and after filling the search box with `infra`.
- **Observe.** Expect `1 - 5 of 7` and `api / build-and-test` initially, then `infra / plan` and no API row. Check that startup produced no app warnings.

## Gotchas

- The rows are demo data. This page does not prove live CI connectivity or Home widget installation. Check the registry separately when changing the shared block.
