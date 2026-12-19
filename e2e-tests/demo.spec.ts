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
  await field.press('Enter');
  await expect(page).toHaveURL(/\/search\?query=payments-api$/);
  await expect(
    page
      .getByRole('list', { name: 'Catalog entities' })
      .getByText('payments-api'),
  ).toBeVisible();
  await go('My Group');
  await expect(
    page.getByRole('heading', { name: 'Payments', exact: true }),
  ).toBeVisible();
  await go('APIs');
  await page.getByText('payment-authorization', { exact: true }).click();
  await expect(
    page.getByText('definition.yaml', { exact: true }).first(),
  ).toBeVisible();
  await go('Docs');
  await page.getByRole('link', { name: /Gateway access/ }).click();
  await expect(
    page.getByRole('link', { name: 'Read API definition' }),
  ).toBeVisible();
  await go('Explore');
  await expect(
    page.getByRole('link', { name: /Commerce Product/ }),
  ).toBeVisible();
  await page.getByRole('link', { name: 'Groups', exact: true }).click();
  await expect(page.getByRole('link', { name: /Payments Owns/ })).toBeVisible();
  await page.getByRole('link', { name: 'Tools', exact: true }).click();
  await expect(
    page.getByRole('link', { name: /Developer hub Service/ }),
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
  await page
    .getByRole('searchbox', { name: 'Search technologies' })
    .fill('AG-UI');
  await expect(page.getByRole('heading', { name: 'AG-UI' })).toBeVisible();
  await go('Visualizer');
  await page.getByRole('link', { name: 'Detailed' }).click();
  await page.getByPlaceholder('Find extension').fill('page:ui-kit/compare');
  await expect(
    page.getByText('page:ui-kit/compare', { exact: true }),
  ).toBeVisible();
  await page.getByRole('link', { name: 'Text', exact: true }).click();
  await expect(page.locator('pre')).toContainText('page:ui-kit/compare');
  await go('Notifications');
  await page
    .getByRole('searchbox', { name: 'Search notifications' })
    .fill('Payment pipeline');
  await page.getByRole('button', { name: 'Mark read' }).click();
  await expect(
    page.getByRole('link', { name: 'Payment pipeline failed' }),
  ).toHaveCount(0);
  await page.getByRole('combobox', { name: 'View' }).selectOption('Read');
  await expect(
    page.getByRole('link', { name: 'Payment pipeline failed' }),
  ).toBeVisible();
  await go('Settings');
  await expect(page.getByRole('link', { name: 'Edit theme' })).toBeVisible();
  await page.getByRole('link', { name: 'Feature Flags' }).click();
  await page.getByRole('checkbox', { name: /Personal reports/ }).check();
  await go('Home');
  await expect(page.getByRole('heading', { name: 'My reports' })).toBeVisible();
});

test('navigates create tools and mobile menus', async ({ page }) => {
  await page
    .getByRole('navigation', { name: 'Main navigation' })
    .getByRole('link', { name: 'Create', exact: true })
    .click();
  await page.getByRole('link', { name: 'Download YAML' }).click();
  await page.getByRole('link', { name: 'Tasks', exact: true }).click();
  await expect(page.getByText('refunds-api · catalog-info.yaml')).toBeVisible();
  await page
    .getByRole('link', { name: 'Template Editor', exact: true })
    .click();
  await expect(page.getByLabel('Template YAML')).toBeVisible();
  await page.setViewportSize({ width: 390, height: 844 });
  await page.getByRole('button', { name: 'Menu', exact: true }).click();
  await page
    .getByRole('dialog')
    .getByRole('link', { name: 'Tech Radar' })
    .click();
  await expect(page.getByRole('heading', { name: 'Tech Radar' })).toBeVisible();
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
