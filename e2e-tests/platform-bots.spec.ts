import { test, expect, type Page } from '@playwright/test';
import { expectNoSeriousA11yViolations } from './a11y';
import { loginAsGuest } from './utils';

const openBots = async (page: Page) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/platform-bots');
  await loginAsGuest(page);
  await expect(page.getByTestId('bot-deploy-bot')).toBeVisible();
};

const setTheme = async (page: Page, mode: 'light' | 'dark') => {
  await page.evaluate(next => {
    document.body.setAttribute('data-theme-mode', next);
    document.documentElement.setAttribute('data-theme-mode', next);
  }, mode);
  await expect(page.locator('body')).toHaveAttribute('data-theme-mode', mode);
};

test('opens a bot, sends a message, shows activity and the info panel', async ({
  page,
}) => {
  await openBots(page);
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

test('keyboard switches bots, sends, and closes artifact and create dialogs', async ({
  page,
}) => {
  await openBots(page);

  await page.getByTestId('bot-cost-bot').focus();
  await page.keyboard.press('Enter');
  await expect(page.getByTestId('open-bot-info')).toContainText('Custo');

  await page.getByRole('textbox', { name: 'Mensagem' }).focus();
  await page.keyboard.type('ola teclado');
  await page.keyboard.press('Enter');
  await expect(page.getByText(/Registrei o pedido/)).toBeVisible();

  await page.getByTestId('bot-deploy-bot').focus();
  await page.keyboard.press('Enter');
  await page.getByRole('button', { name: 'promote-1842.md' }).focus();
  await page.keyboard.press('Enter');
  await expect(page.getByTestId('artifact-panel')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByTestId('artifact-panel')).toBeHidden();

  await page.getByRole('button', { name: 'Novo bot' }).focus();
  await page.keyboard.press('Enter');
  await expect(page.getByTestId('create-bot-dialog')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByTestId('create-bot-dialog')).toBeHidden();
});

test('renders markdown, a gif, a video, a dashboard and a generated card', async ({
  page,
}) => {
  await openBots(page);
  await expect(page.getByRole('cell', { name: 'verde' })).toBeVisible();
  await expect(
    page.getByRole('link', { name: 'payments-api' }).first(),
  ).toHaveAttribute('rel', 'noopener noreferrer');
  const gif = page.getByRole('button', {
    name: 'GIF do rollout do payments-api',
  });
  await expect(gif).toBeVisible();
  await expect
    .poll(async () =>
      gif
        .locator('img')
        .evaluate(node => (node as HTMLImageElement).naturalWidth),
    )
    .toBeGreaterThan(0);
  const video = page.getByLabel('Vídeo curto do rollout');
  await expect(video).toBeVisible();
  await expect(video).not.toHaveAttribute('autoplay');
  await expect(page.getByText('Custo por dia')).toBeVisible();
  await expect(
    page.getByRole('paragraph').filter({
      hasText: 'Custo diário de payments-api na semana, pico na quinta.',
    }),
  ).toBeVisible();
  await expect(
    page.getByRole('button', { name: 'Pedir ok do owner' }),
  ).toBeVisible();
  await expect(page.getByText(/k8s_get_resources/)).toBeVisible();

  await gif.click();
  await expect(page.getByTestId('artifact-panel')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByTestId('artifact-panel')).toBeHidden();
});

test('axe finds no serious or critical issues in light or dark', async ({
  page,
}) => {
  await openBots(page);
  await expectNoSeriousA11yViolations(page);

  await page.getByTestId('open-bot-info').click();
  await expect(
    page.getByRole('button', { name: 'Apagar' }).first(),
  ).toBeVisible();
  await expectNoSeriousA11yViolations(page);
  await page.keyboard.press('Escape');

  await page.getByRole('button', { name: 'Novo bot' }).click();
  await expect(page.getByTestId('create-bot-dialog')).toBeVisible();
  await expectNoSeriousA11yViolations(page);
  await page.keyboard.press('Escape');

  await setTheme(page, 'dark');
  await expectNoSeriousA11yViolations(page);

  await page.getByTestId('open-bot-info').click();
  await expect(
    page.getByRole('button', { name: 'Apagar' }).first(),
  ).toBeVisible();
  await expectNoSeriousA11yViolations(page);
  await page.keyboard.press('Escape');

  await page.getByRole('button', { name: 'Novo bot' }).click();
  await expect(page.getByTestId('create-bot-dialog')).toBeVisible();
  await expectNoSeriousA11yViolations(page);
});
