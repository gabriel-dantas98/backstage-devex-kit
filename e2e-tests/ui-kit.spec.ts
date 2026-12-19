import { expectNoSeriousA11yViolations } from './a11y';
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

  await page.getByText('api / build-and-test').hover();
  await expectNoSeriousA11yViolations(page);
  await page.getByRole('link', { name: 'Settings', exact: true }).click();
  await page.getByRole('button', { name: 'Dark', exact: true }).click();
  await page.getByRole('link', { name: 'Pipelines', exact: true }).click();
  await expect(page.locator('body')).toHaveAttribute('data-theme-mode', 'dark');
  await page.getByText('api / build-and-test').hover();
  await expectNoSeriousA11yViolations(page);

  await page.getByRole('searchbox').fill('infra');
  await expect(page.getByText('infra / plan')).toBeVisible();
  await expect(page.getByText('api / build-and-test')).toHaveCount(0);
});

test('reviews a failed run with Deploy and reads its report on mobile', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/ui-kit/pipelines');
  await loginAsGuest(page);
  await page.getByRole('button', { name: /Failed 1/ }).click();
  await expect(page.getByText('web / build-and-test')).toBeVisible();
  await expectNoSeriousA11yViolations(page);
  await page.getByRole('button', { name: 'Investigate' }).click();
  const draft = page.getByRole('textbox', { name: 'Mensagem' });
  await expect(draft).toHaveValue(/feat\/home · commit 9f8e7d6/);
  await expect(page.getByTestId('chat-log')).not.toContainText('9f8e7d6');
  expect(page.url()).not.toContain('9f8e7d6');
  const send = page.getByRole('button', { name: 'Enviar' });
  await expect(send).toBeInViewport({ ratio: 1 });
  await send.click();
  await expect(draft).toHaveValue('');
  await page.getByRole('button', { name: 'investigacao.md' }).click();
  const panel = page.getByTestId('artifact-panel');
  await expect(panel).toContainText('HTTP 401');
  await expect(panel).toContainText('9f8e7d6');
  await panel.getByRole('button', { name: 'Fechar' }).click();
  await page.getByRole('button', { name: 'Trocar de bot' }).click();
  await page.getByTestId('bot-cost-bot').click();
  await expect(page.getByTestId('open-bot-info')).toContainText('Custo');
  await expect(draft).toHaveValue('');
});
