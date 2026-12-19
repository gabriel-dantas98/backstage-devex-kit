import { expect, test } from '@playwright/test';
import { expectNoSeriousA11yViolations } from './a11y';
import { loginAsGuest } from './utils';

test('previews, pins, reloads and removes a personal catalog report', async ({
  page,
}) => {
  await page.goto('/?reports=1');
  await loginAsGuest(page);
  const reports = page.getByRole('region', { name: 'My reports' });
  await reports
    .getByRole('textbox', { name: 'Report request' })
    .fill('Serviços em produção por equipe');
  await reports.getByRole('button', { name: 'Generate report' }).click();
  const card = reports.getByRole('article', {
    name: 'Services in production by owner',
  });
  await expect(card.getByText('team-payments')).toBeVisible();
  await card.getByRole('button', { name: 'Pin to home' }).click();
  await expect(card.getByText(/Pinned/)).toBeVisible();
  await page.reload();
  await expect(card.getByText('team-payments')).toBeVisible();
  await page.setViewportSize({ width: 390, height: 844 });
  await expectNoSeriousA11yViolations(page);
  expect(
    await page.evaluate(() => document.body.scrollWidth),
  ).toBeLessThanOrEqual(390);
  await card.getByRole('button', { name: 'Remove' }).click();
  await expect(card).toHaveCount(0);
  await page.reload();
  await expect(reports).toBeVisible();
  await expect(card).toHaveCount(0);
  await page.goto('/');
  await expect(
    page.getByRole('heading', { name: 'Developer home' }),
  ).toBeVisible();
  await expect(reports).toHaveCount(0);
});
