import { fileURLToPath } from 'node:url';
import { chromium, expect } from '@playwright/test';

// Run from the repo root with an unconfigured demo instance of yarn dev.
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || undefined,
});
try {
  const page = await browser.newPage({
    baseURL: 'http://localhost:3000',
    viewport: { width: 1440, height: 880 },
    deviceScaleFactor: 1.5,
    reducedMotion: 'reduce',
    colorScheme: 'light',
  });
  const button = name =>
    page.getByRole('button', { name, exact: typeof name === 'string' });
  async function capture(name, selector) {
    await page.mouse.move(240, 5);
    await page.evaluate(async () => {
      await document.fonts.ready;
      await new Promise(resolve =>
        requestAnimationFrame(() => requestAnimationFrame(resolve)),
      );
    });
    const target = selector ? page.locator(selector) : page;
    const path = fileURLToPath(
      new URL(`../docs/media/${name}.png`, import.meta.url),
    );
    await target.screenshot({ path, animations: 'disabled' });
    console.log(path);
  }
  if (process.argv.includes('--github')) {
    // Only run against the public preset from yarn dev:github.
    await page.goto('/ui-kit/service?service=devex-kit&view=changes');
    await button('Enter').click();
    const review = page.getByRole('article', { name: 'Pull request #17' });
    await expect(review).toContainText('gabriel-dantas98/backstage-devex-kit', {
      timeout: 20000,
    });
    await expect(review.locator('.dk-md')).toBeVisible();
    await expect(
      page.getByRole('combobox', { name: 'Service' }).locator('option'),
    ).toHaveCount(2);
    await capture('github-connected');
  } else {
    await page.goto('/ui-kit/service');
    await button('Enter').click();
    await expect(
      page.getByRole('heading', { name: 'payments-api' }),
    ).toBeVisible();
    await expect(page.getByText('Demo data', { exact: true })).toBeVisible();
    await page.locator('.recharts-area-curve').waitFor();
    await capture('developer-hub');
    await button('Inspect logs').click();
    await page
      .getByRole('combobox', { name: 'Log level' })
      .selectOption('error');
    await button(/504.*upstream timeout/).click();
    await button('Open trace').waitFor();
    await capture('logs', '.dk-logs');
    await button('Open trace').click();
    await expect(
      page.getByRole('region', { name: 'Trace ea1d0c44' }),
    ).toContainText('Upstream timeout');
    await capture('trace', '.dx-trace');
    await button('Topology').click();
    await page.locator('.dx-topology-node').first().waitFor();
    await capture('topology', '.dx-topology');
    await button('Pull request').click();
    await button(/Files changed/).click();
    await button('Split').click();
    for (const file of (await page.locator('.dx-pr-path').all()).slice(1))
      await file.click();
    await capture('pull-request', '.dx-pr-review');
    await page.setViewportSize({ width: 1510, height: 880 });
    await button('UI Showcase').click();
    await page
      .getByRole('searchbox', { name: 'Find example' })
      .fill('icon pack');
    await button('Icon pack').click();
    await page.getByRole('searchbox', { name: 'Search icons' }).waitFor();
    await capture('icons', '.hub-example');
    await button('Developer hub').click();
    await button('Service catalog').click();
    await page.getByRole('searchbox', { name: 'Find service' }).waitFor();
    await capture('catalog', '.dxp-root');
    await page.setViewportSize({ width: 1440, height: 880 });
    await page.goto('/');
    await expect(
      page.getByRole('region', { name: 'Needs you' }).getByRole('listitem'),
    ).not.toHaveCount(0);
    await capture('home');
    await page.getByRole('link', { name: 'View catalog' }).click();
    await button(/^Components/).click();
    const entities = page.getByRole('list', { name: 'Catalog entities' });
    await expect(entities.getByRole('listitem')).toHaveCount(7);
    await capture('software-catalog');
    await entities.getByRole('link', { name: /^payments-api/ }).click();
    await page.locator('.recharts-area-curve').waitFor();
    await page
      .getByRole('link', { name: /team-payments/ })
      .first()
      .waitFor();
    await capture('entity');
    await page.goto('/create');
    await page.getByRole('link', { name: 'Download YAML' }).waitFor();
    await capture('create');
  }
} finally {
  await browser.close();
}
