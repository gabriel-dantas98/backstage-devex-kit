import { expect, test } from '@playwright/test';
import { loginAsGuest } from './utils';
import { expectNoSeriousA11yViolations } from './a11y';

test('offers first-access help before authentication and keeps the destination', async ({
  page,
}) => {
  await page.goto('/settings/auth-providers');
  await expect(
    page.getByRole('heading', { name: 'Welcome to DevEx Kit' }),
  ).toBeVisible();
  await expect(
    page.getByRole('navigation', { name: 'Main navigation' }),
  ).toHaveCount(0);
  await expectNoSeriousA11yViolations(page);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.getByText('First time here?').click();
  await expect(page.getByText(/No password is required/)).toBeVisible();
  await expect(
    page.getByRole('link', { name: /Backstage guide/ }),
  ).toHaveAttribute('href', 'https://backstage.io/docs/getting-started/');
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth),
  ).toBeLessThanOrEqual(390);
  await loginAsGuest(page);
  await expect(
    page.getByRole('tab', { name: 'Authentication Providers' }),
  ).toHaveAttribute('aria-selected', 'true');
  await page.getByRole('tab', { name: 'General' }).click();
  await expect(page.getByText('user:development/guest')).toBeVisible();
  await page.reload();
  await page.getByRole('button', { name: 'more', exact: true }).click();
  await page.getByText(/^Sign out$/i).click();
  await expect(page.getByRole('button', { name: 'Enter' })).toBeVisible();
});
