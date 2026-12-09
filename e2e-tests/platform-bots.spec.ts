import { test, expect } from '@playwright/test';
import { loginAsGuest } from './utils';

test('opens a bot, sends a message, shows activity and the info panel', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/platform-bots');
  await loginAsGuest(page);

  await expect(page.getByTestId('bot-deploy-bot')).toBeVisible();
  await page.getByTestId('bot-deploy-bot').click();

  await expect(page.getByTestId('activity-stream').first()).toBeVisible();
  await expect(page.getByText('Criou o relatório')).toBeVisible();
  await page.getByRole('button', { name: 'Detalhes' }).first().click();
  await expect(page.getByText(/catalog.search/)).toBeVisible();

  await page.getByRole('textbox', { name: 'Mensagem' }).fill('ping');
  await page.getByRole('button', { name: 'Enviar' }).click();
  await expect(page.getByText(/Registrei o pedido/)).toBeVisible();

  const thumb = page.getByRole('button', { name: 'Reagir com 👍' }).first();
  await thumb.click();
  await expect(thumb).toHaveAttribute('aria-pressed', 'true');

  await page.getByTestId('open-bot-info').click();
  const panel = page.getByTestId('bot-info-panel');
  await expect(panel).toBeVisible();
  await expect(panel).toContainText('Instruções');
  await expect(panel).toContainText('sexta');
  await expect(panel.getByText('Memória')).toBeVisible();
  await expect(panel.getByText('Rotinas')).toBeVisible();
  await expect(panel.getByText('Conexões')).toBeVisible();

  await page.keyboard.press('Escape');
  await expect(panel).toBeHidden();

  await page.getByRole('button', { name: 'Novo bot' }).click();
  await page
    .getByRole('textbox', { name: 'Nome' })
    .pressSequentially('Auditor');
  await page
    .getByRole('textbox', { name: 'Cargo' })
    .pressSequentially('Segurança');
  await page
    .getByRole('textbox', { name: 'Instruções' })
    .pressSequentially('Revisa permissões novas.');
  await page.getByRole('button', { name: 'Criar bot' }).click();
  await expect(page.getByText('Pronto para falar com Auditor')).toBeVisible();
});
