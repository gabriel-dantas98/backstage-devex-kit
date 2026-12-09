import { expect, type Page } from '@playwright/test';

export async function loginAsGuest(page: Page) {
  const enter = page.getByRole('button', { name: 'Enter' });
  await expect(enter).toBeVisible();
  await enter.click();
  await expect(enter).toHaveCount(0);
}
