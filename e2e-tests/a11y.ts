import AxeBuilder from '@axe-core/playwright';
import { expect, type Page } from '@playwright/test';

const scopes = ['.pb-root', '.pb-create-dialog', '.dx-pipelines', '.hub-shell'];

/** Fail the test on serious or critical axe violations inside plugin content. */
export async function expectNoSeriousA11yViolations(page: Page) {
  await page.evaluate(
    () =>
      new Promise<void>(resolve => {
        requestAnimationFrame(() => requestAnimationFrame(() => resolve()));
      }),
  );
  await page.waitForTimeout(400);
  let builder = new AxeBuilder({ page });
  for (const selector of scopes) {
    if ((await page.locator(selector).count()) > 0) {
      builder = builder.include(selector);
    }
  }
  const results = await builder.analyze();
  const violations = results.violations.filter(
    violation =>
      violation.impact === 'serious' || violation.impact === 'critical',
  );
  expect(violations, JSON.stringify(violations, null, 2)).toEqual([]);
}
