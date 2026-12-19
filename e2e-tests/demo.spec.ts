import { expect, test } from '@playwright/test';
import { expectNoSeriousA11yViolations } from './a11y';
import { loginAsGuest } from './utils';

test.beforeEach(async ({ page }) => {
  await page.goto('/compare');
  await loginAsGuest(page);
  await expect(
    page.getByRole('heading', { name: 'Compare demos' }),
  ).toBeVisible();
});

test('pairs the official navigation with local catalog journeys', async ({
  page,
}) => {
  const nav = page.getByRole('navigation', { name: 'Main navigation' });
  await expect(
    page.getByRole('group', { name: 'Destination' }).getByRole('button'),
  ).toHaveCount(12);
  await expect(nav.getByText('MUI to BUI')).toHaveCount(0);
  const go = async (name: string) =>
    nav.getByRole('link', { name, exact: true }).click();
  await nav.getByRole('button', { name: 'Search' }).click();
  const field = page.getByRole('searchbox', { name: 'Search DevEx Kit' });
  await field.fill('payments-api');
  await expect(
    page.getByRole('dialog').getByRole('link', { name: /payments-api/ }),
  ).toBeVisible();
  // The dev search engine rebuilds both indices after a cold start.
  await field.press('Enter');
  await expect(page).toHaveURL(/\/search\?query=payments-api$/);
  let retry = false;
  await expect(async () => {
    if (retry) await page.reload();
    retry = true;
    await expect(
      page.getByRole('link', { name: 'payments-api', exact: true }),
    ).toHaveAttribute('href', '/catalog/default/component/payments-api');
    await expect(
      page
        .getByRole('link', {
          name: /Payment authorization .*payments-api docs/,
        })
        .first(),
    ).toBeVisible();
  }).toPass({ timeout: 18000, intervals: [500, 1000] });
  await go('My Group');
  await expect(
    page.getByRole('heading', { name: 'Payments', level: 1, exact: true }),
  ).toBeVisible();
  await go('APIs');
  await page
    .getByRole('link', { name: 'Payment authorization', exact: true })
    .click();
  await page.getByRole('link', { name: 'Definition', exact: true }).click();
  await expect(page).toHaveURL(/payment-authorization\/definition/);
  await expect(page.getByText(/openapi/i).first()).toBeVisible();
  await go('Explore');
  await expect(
    page.locator('a[href="/catalog/default/domain/commerce"]'),
  ).toBeVisible();
  await page.getByRole('tab', { name: 'Groups' }).click();
  await expect(
    page.getByRole('link', { name: 'Payments', exact: true }),
  ).toBeVisible();
  await page.getByRole('tab', { name: 'Tools' }).click();
  await expect(
    page.getByRole('article').getByRole('heading', { name: 'Developer hub' }),
  ).toBeVisible();
});

test('inspects the radar, real extension tree and local preferences', async ({
  page,
}) => {
  const go = async (name: string) =>
    page
      .getByRole('navigation', { name: 'Main navigation' })
      .getByRole('link', { name, exact: true })
      .click();
  await go('Tech Radar');
  await page.getByRole('textbox', { name: 'Search' }).fill('AG-UI');
  await page.getByRole('button', { name: 'AG-UI', exact: true }).click();
  await expect(
    page.getByRole('heading', { name: 'AG-UI' }).last(),
  ).toBeVisible();
  await page.keyboard.press('Escape');
  await go('Visualizer');
  const graph = page.getByRole('region', { name: 'Extension graph' });
  await expect(graph.locator('svg path[data-active]').first()).toBeAttached();
  await page.getByRole('button', { name: 'Expand all' }).click();
  await expect(
    graph.getByRole('button', { name: 'page:ui-kit/compare' }),
  ).toBeAttached();
  await page.getByRole('button', { name: 'Collapse groups' }).click();
  await page
    .getByRole('searchbox', { name: 'Find extension' })
    .fill('page:ui-kit/compare');
  const target = graph.getByRole('button', { name: 'page:ui-kit/compare' });
  await target.click();
  await expect(target).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByText('Plugin · ui-kit')).toBeVisible();
  await page.getByRole('button', { name: 'Fit graph' }).click();
  await page.getByRole('link', { name: 'Detailed' }).click();
  await page.getByPlaceholder('Find extension').fill('page:ui-kit/compare');
  await expect(
    page.getByText('page:ui-kit/compare', { exact: true }),
  ).toBeVisible();
  await page.getByRole('link', { name: 'Text', exact: true }).click();
  await expect(page.locator('pre')).toContainText('page:ui-kit/compare');
  await go('Settings');
  await expect(page.getByRole('link', { name: 'Edit theme' })).toBeVisible();
  await page.getByRole('tab', { name: 'Feature Flags' }).click();
  await page.getByRole('button', { name: /devex-reports/ }).click();
  await go('Home');
  await page.reload();
  await expect(page.getByRole('heading', { name: 'My reports' })).toBeVisible();
});

test('navigates create tools and mobile menus', async ({ page }) => {
  await page
    .getByRole('navigation', { name: 'Main navigation' })
    .getByRole('link', { name: 'Create', exact: true })
    .click();
  await expect(
    page.getByRole('link', { name: 'Download YAML' }),
  ).toHaveAttribute('href', '/draft');
  await page.getByRole('button', { name: 'Choose' }).click();
  await page
    .getByRole('textbox', { name: 'Component name' })
    .fill('refunds-api');
  const owner = page.getByRole('combobox');
  await owner.fill('team-payments');
  await owner.press('ArrowDown');
  await owner.press('Enter');
  await page.getByRole('button', { name: 'Review' }).click();
  await expect(
    page.getByRole('cell', { name: 'group:default/team-payments' }),
  ).toBeVisible();
  await page.getByRole('button', { name: 'Create', exact: true }).click();
  await expect(
    page.getByRole('heading', { name: 'Catalog descriptor' }),
  ).toBeVisible({ timeout: 15000 });
  await expect(page.getByText(/Verified team/)).toBeVisible();
  const taskId = new URL(page.url()).pathname.split('/').pop()!;
  await page.getByRole('tab', { name: 'Tasks', exact: true }).click();
  await expect(page.getByRole('row').filter({ hasText: taskId })).toBeVisible();
  await page.reload();
  await expect(page.getByRole('row').filter({ hasText: taskId })).toBeVisible();
  await page.getByRole('tab', { name: 'Template Editor' }).click();
  await expect(
    page.getByRole('heading', { name: 'Template Form Playground' }),
  ).toBeVisible();
  await page.setViewportSize({ width: 390, height: 844 });
  await page.getByRole('button', { name: 'Menu', exact: true }).click();
  await page
    .getByRole('dialog')
    .getByRole('link', { name: 'Tech Radar' })
    .click();
  await expect(
    page.getByRole('heading', { name: 'Tech Radar' }).first(),
  ).toBeVisible();
  await expect
    .poll(() => page.evaluate(() => document.documentElement.scrollWidth))
    .toBeLessThanOrEqual(390);
  await page.keyboard.press('Control+k');
  await expect(
    page.getByRole('searchbox', { name: 'Search DevEx Kit' }),
  ).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog')).toHaveCount(0);
});

test('opens matching windows without sending local data to the other portal', async ({
  page,
  context,
}) => {
  const options = page.getByRole('group', { name: 'Destination' });
  await options.getByRole('button', { name: 'My Group', exact: true }).click();
  // Keep the official site out of CI. Verify the outgoing URL only.
  await context.route('https://demo.backstage.io/**', route =>
    route.fulfill({
      contentType: 'text/html',
      body: 'Official demo route stub',
    }),
  );
  const left = context.waitForEvent('page');
  await page.getByRole('button', { name: 'Backstage · My Group' }).click();
  await expect(await left).toHaveURL(
    'https://demo.backstage.io/catalog/default/Group/team-a',
  );
  const right = context.waitForEvent('page');
  await page.getByRole('button', { name: 'DevEx Kit · My Group' }).click();
  await expect(await right).toHaveURL(
    /\/catalog\/default\/group\/team-payments$/,
  );
});

test('keeps all comparison targets accessible in a half-width window', async ({
  page,
}) => {
  await page.setViewportSize({ width: 640, height: 720 });
  const options = page.getByRole('group', { name: 'Destination' });
  for (const label of [
    'Search',
    'Home',
    'Catalog',
    'My Group',
    'APIs',
    'Docs',
    'Create',
    'Explore',
    'Tech Radar',
    'Visualizer',
    'Notifications',
    'Settings',
  ]) {
    await options.getByRole('button', { name: label, exact: true }).click();
    await expect(
      page.getByRole('button', { name: `Open Backstage · ${label}` }),
    ).toBeVisible();
    await expect(
      page.getByRole('button', { name: `Open DevEx Kit · ${label}` }),
    ).toBeVisible();
  }
  await expectNoSeriousA11yViolations(page);
  await expect
    .poll(() => page.evaluate(() => document.documentElement.scrollWidth))
    .toBeLessThanOrEqual(640);
});

test('stars real TechDocs, searches another chapter and reloads its deep link', async ({
  page,
}) => {
  await page
    .getByRole('navigation', { name: 'Main navigation' })
    .getByRole('link', { name: 'Docs', exact: true })
    .click();
  await expect(page.getByRole('menuitem', { name: 'Owned 1' })).toBeVisible();
  await page.getByRole('menuitem', { name: /^All [0-9]+/ }).click();
  const gateway = page.getByRole('row', { name: /edge-gateway/ });
  await gateway.getByRole('button', { name: 'Add to favorites' }).click();
  await page.getByRole('menuitem', { name: 'Starred 1' }).click();
  await gateway.getByRole('link', { name: 'edge-gateway' }).click();
  await expect(
    page.getByRole('navigation', { name: 'Table of contents' }),
  ).toBeVisible();
  await page.getByRole('searchbox', { name: 'Search docs' }).fill('rejection');
  // The previous suggestions stay visible until the new search completes.
  const result = page.getByRole('option').first();
  await expect(result).toHaveAccessibleName(/^Troubleshoot a rejection/);
  await result.click();
  await expect(page).toHaveURL(
    /\/docs\/default\/component\/edge-gateway\/sessions\/#troubleshoot-a-rejection$/,
  );
  await page.reload();
  await expect(
    page.getByRole('heading', { name: /Troubleshoot a rejection/ }),
  ).toBeVisible();
  await expect(
    page.getByRole('link', { name: 'edge-gateway', exact: true }),
  ).toHaveAttribute('href', '/catalog/default/component/edge-gateway');
});

test('delivers a test notification via Backstage and persists the read status', async ({
  page,
}) => {
  await page.goto('/settings/notifications');
  await page.getByRole('button', { name: 'Send test notification' }).click();
  await expect(
    page.getByRole('status').filter({ hasText: 'Test notification sent' }),
  ).toBeVisible();
  await page.getByRole('link', { name: 'Open inbox' }).click();
  const rows = page.getByRole('row', { name: /DevEx Kit test notification/ });
  await expect(rows.first()).toBeVisible();
  const count = await rows.count();
  await rows
    .first()
    .getByRole('button', { name: 'Mark selected as read', exact: true })
    .click();
  await expect(rows).toHaveCount(count - 1);
  await page.reload();
  await expect(
    page.getByRole('heading', { name: /Unread notifications/ }),
  ).toBeVisible();
  await expect(rows).toHaveCount(count - 1);
});

test('serves both metadata and content for the repository guide', async ({
  page,
}) => {
  await page.goto(
    '/docs/default/component/backstage-devex-kit/architecture/portal/',
  );
  await expect(
    page.getByRole('heading', { name: /DevEx Kit e Backstage/ }),
  ).toBeVisible();
  await expect(
    page.getByRole('link', { name: 'backstage-devex-kit', exact: true }),
  ).toHaveAttribute('href', '/catalog/default/component/backstage-devex-kit');
  await expect(
    page.getByRole('heading', { name: /De-para das 12 rotas/ }),
  ).toBeAttached();
});

test('does not substitute example technologies when radar is unavailable', async ({
  page,
}) => {
  await page.route('**/api/tech-radar/data', route =>
    route.fulfill({ status: 503 }),
  );
  await page.goto('/tech-radar');
  await expect(page.getByText(/Radar unavailable/).first()).toBeVisible();
  await expect(page.getByRole('button', { name: 'Webpack' })).toHaveCount(0);
});
