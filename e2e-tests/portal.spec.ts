import { expect, test } from '@playwright/test';
import { expectNoSeriousA11yViolations } from './a11y';
import { loginAsGuest } from './utils';

test.beforeEach(async ({ page }) => {
  await page.goto('/');
  await loginAsGuest(page);
  await expect(
    page.getByRole('heading', { level: 1, name: 'Developer home' }),
  ).toBeVisible();
});

test('finds a component from home and follows its catalog ownership and YAML', async ({
  page,
}) => {
  const search = page.getByRole('searchbox', { name: 'Search catalog' });
  await search.fill('payments-api');
  await search.press('Enter');
  await expect(
    page.getByRole('heading', { level: 1, name: 'Software catalog' }),
  ).toBeVisible();
  await expect(page).toHaveURL(/\/catalog\?q=payments-api$/);
  await expect(search).toHaveValue('payments-api');
  const service = page
    .getByRole('list', { name: 'Catalog entities' })
    .getByRole('link', { name: /^payments-api\b/ });
  await expect(service).toHaveAttribute(
    'href',
    '/catalog/default/component/payments-api',
  );
  await expectNoSeriousA11yViolations(page);
  await service.click();
  await expect(
    page.getByRole('heading', { level: 1, name: 'payments-api' }),
  ).toBeVisible();
  await expect(
    page.getByRole('link', { name: /team-payments/ }).first(),
  ).toHaveAttribute('href', '/catalog/default/group/team-payments');
  await expectNoSeriousA11yViolations(page);
  await expect(
    page.getByRole('link', { name: 'storefront', exact: true }),
  ).toHaveAttribute('href', '/catalog/default/system/storefront');
  await expect(
    page.getByRole('link', { name: /payment-authorization/ }),
  ).toHaveAttribute('href', '/catalog/default/api/payment-authorization');
  await page.getByText('Inspect YAML', { exact: true }).click();
  await expect(page.getByTestId('code-snippet').first()).toContainText(
    /name:\s*payments-api/,
  );
});

test('stars a service on home, finds it in Starred and opens component creation', async ({
  page,
}) => {
  const panel = page.getByRole('region', { name: 'Software catalog' });
  const star = panel.getByRole('button', {
    name: 'Star payments-api',
    exact: true,
  });
  await expect(star).toHaveAttribute('aria-pressed', 'false');
  await expectNoSeriousA11yViolations(page);
  await star.click();
  await expect(star).toHaveAttribute('aria-pressed', 'true');
  await panel.getByRole('button', { name: 'Starred' }).click();
  await expect(panel.getByRole('listitem')).toHaveCount(1);
  await expect(panel.getByRole('link', { name: /payments-api/ })).toBeVisible();
  await star.click();
  await expect(panel.getByText(/Select the star/)).toBeVisible();
  await page
    .getByRole('link', { name: 'Create component', exact: true })
    .click();
  await expect(page).toHaveURL(/\/create\/templates/);
  await expect(
    page.getByRole('heading', { name: 'Create component', level: 1 }),
  ).toBeVisible();
});

test('combines server-side catalog filters and switches to list view on mobile', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.getByRole('link', { name: 'View catalog' }).click();
  await page.getByRole('button', { name: /^Components\b/ }).click();
  await page
    .getByRole('combobox', { name: 'Owner' })
    .selectOption('team-payments');
  await page
    .getByRole('combobox', { name: 'Lifecycle' })
    .selectOption('production');
  await page.getByRole('button', { name: 'List view' }).click();
  const results = page.getByRole('list', { name: 'Catalog entities' });
  await expect(results.getByRole('listitem')).toHaveCount(1);
  await expect(
    results.getByRole('link', { name: /payments-api/ }),
  ).toBeVisible();
  await expect(page.getByRole('button', { name: 'List view' })).toHaveAttribute(
    'aria-pressed',
    'true',
  );
  await page.getByRole('button', { name: 'Reset filters' }).click();
  await expect(
    results.getByRole('link', { name: /orders-store/ }),
  ).toBeVisible();
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth),
  ).toBeLessThanOrEqual(390);
});

test('keeps native routes accessible from compact and mobile navigation', async ({
  page,
}) => {
  const sidebar = page.getByTestId('sidebar-root');
  await sidebar.getByRole('button', { name: 'Collapse sidebar' }).click();
  await expect(
    sidebar.getByRole('button', { name: 'Expand sidebar' }),
  ).toBeVisible();
  await page.setViewportSize({ width: 390, height: 844 });
  const open = sidebar.getByRole('button', { name: 'Menu', exact: true });
  const menu = sidebar.getByRole('dialog', { name: 'Portal menu' });
  await open.click();
  await expect(menu).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(menu).toBeHidden();
  await open.click();
  await menu.getByRole('link', { name: 'Catalog', exact: true }).click();
  await expect(menu).toBeHidden();
  await expect(
    page.getByRole('heading', { name: 'Software catalog' }),
  ).toBeVisible();
  await page.goto('/home');
  await expect(page).toHaveURL('http://localhost:3000/');
  await expect(
    page.getByRole('heading', { name: 'Developer home' }),
  ).toBeVisible();
});

test('shares catalog favorites with Home and filters them before pagination', async ({
  page,
}) => {
  await page.getByRole('link', { name: 'View catalog' }).click();
  await expect(
    page.getByRole('button', { name: /^Components/ }),
  ).toHaveAttribute('aria-current', 'page');
  const star = page.getByRole('button', {
    name: 'Star payments-api',
    exact: true,
  });
  await star.click();
  await expect(star).toHaveAttribute('aria-pressed', 'true');
  await page.getByRole('button', { name: /^Starred/ }).click();
  const list = page.getByRole('list', { name: 'Catalog entities' });
  await expect(list.getByRole('listitem')).toHaveCount(1);
  await expect(list).toContainText('payments-api');
  await page.getByRole('link', { name: 'Home', exact: true }).click();
  await page.getByRole('button', { name: 'Starred', exact: true }).click();
  await expect(star).toHaveAttribute('aria-pressed', 'true');
});

test('preserves native Home widgets, Catalog filters and export controls', async ({
  page,
}) => {
  await page.getByText('My widgets', { exact: true }).click();
  await expect(page.getByRole('button', { name: 'Add widget' })).toBeVisible();
  await page.getByRole('link', { name: 'View catalog' }).click();
  await page.getByRole('button', { name: 'Advanced filters' }).click();
  await page.getByRole('button', { name: 'Export selection' }).click();
  const dialog = page.getByRole('dialog');
  await expect(dialog.getByRole('button', { name: 'Confirm' })).toBeEnabled();
  await page.keyboard.press('Escape');
  await page.getByRole('button', { name: 'Back to catalog' }).click();
  await expect(
    page.getByRole('heading', { name: 'Software catalog', level: 1 }),
  ).toBeVisible();
});

test('restores the exact catalog search after visiting native filters', async ({
  page,
}) => {
  const query =
    'q=payments-api&owner=team-payments&lifecycle=production&kind=Component&view=list';
  await page.goto(`/catalog?${query}`);
  await page.getByRole('button', { name: 'Advanced filters' }).click();
  await expect(
    page.getByRole('button', { name: 'Payments', exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole('textbox', { name: 'Search', exact: true }),
  ).toHaveValue('payments-api');
  await expect(
    page.getByRole('link', { name: 'payments-api', exact: true }).first(),
  ).toBeVisible();
  await page.getByRole('button', { name: 'Back to catalog' }).click();
  await expect.poll(() => new URL(page.url()).search.slice(1)).toBe(query);
});
