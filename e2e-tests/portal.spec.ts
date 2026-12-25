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

test('shows what needs the team, opens the pipelines and starts a component', async ({
  page,
}) => {
  const needsYou = page.getByRole('region', { name: 'Needs you' });
  await expect(
    needsYou.getByText('payments / build-and-test failed 2 times on main'),
  ).toBeVisible();
  await expect(needsYou.getByText('Your team owns payments-api')).toBeVisible();
  await expect(needsYou.getByText('Demo data')).toBeVisible();
  await expect(
    page
      .getByRole('region', { name: 'Your services' })
      .getByRole('link', { name: /payments-api.*Needs you/ }),
  ).toBeVisible();
  await expect(
    page
      .getByRole('region', { name: 'Across engineering' })
      .getByRole('listitem'),
  ).toHaveCount(2);
  await expectNoSeriousA11yViolations(page);
  await page.evaluate(() => {
    document.body.setAttribute('data-theme-mode', 'dark');
    document.documentElement.setAttribute('data-theme-mode', 'dark');
  });
  await expectNoSeriousA11yViolations(page);
  await page.setViewportSize({ width: 390, height: 844 });
  await expectNoSeriousA11yViolations(page);
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth),
  ).toBeLessThanOrEqual(390);
  await needsYou.getByRole('link', { name: /^Review pipelines/ }).click();
  await expect(page).toHaveURL(/\/ui-kit\/pipelines$/);
  await page.goto('/');
  await page
    .getByRole('link', { name: 'Create component', exact: true })
    .click();
  await expect(page).toHaveURL(/\/create$/);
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
    name: 'Star identity',
    exact: true,
  });
  await star.click();
  await expect(star).toHaveAttribute('aria-pressed', 'true');
  await page.getByRole('button', { name: /^Starred/ }).click();
  const list = page.getByRole('list', { name: 'Catalog entities' });
  await expect(list.getByRole('listitem')).toHaveCount(1);
  await expect(list).toContainText('identity');
  await page.getByRole('link', { name: 'Home', exact: true }).click();
  await expect(
    page
      .getByRole('region', { name: 'Your services' })
      .getByRole('link', { name: /^identity/ }),
  ).toBeVisible();
});
