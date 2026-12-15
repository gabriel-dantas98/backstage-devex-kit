import { test, expect } from '@playwright/test';
import { loginAsGuest } from './utils';

test('CI/CD table renders, paginates and filters', async ({ page }) => {
  const startupWarnings: string[] = [];
  page.on('console', message => {
    if (message.text().includes('App startup encountered warnings:')) {
      startupWarnings.push(message.text());
    }
  });
  await page.goto('/ui-kit/pipelines');
  await loginAsGuest(page);

  await expect(page.getByText('api / build-and-test')).toBeVisible();
  expect(startupWarnings).toEqual([]);
  await expect(page.getByText('1 - 5 of 7')).toBeVisible();

  await page.getByRole('searchbox').fill('infra');
  await expect(page.getByText('infra / plan')).toBeVisible();
  await expect(page.getByText('api / build-and-test')).toHaveCount(0);
});
