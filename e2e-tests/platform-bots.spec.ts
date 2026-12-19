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

const shot = async (page: Page, name: string) => {
  const dir = process.env.AVATAR_SHOTS;
  if (!dir) return;
  await page.screenshot({ path: `${dir}/${name}.png` });
};

test('avatars render in light and dark and animate while a send is in flight', async ({
  page,
}) => {
  await openBots(page);
  await setTheme(page, 'light');
  const sidebar = page.getByTestId('bot-deploy-bot').locator('svg.bka');
  await expect(sidebar).toHaveAttribute('data-preset', 'antena');
  await expect(sidebar).toHaveAttribute('data-state', 'idle');
  await expect(sidebar.locator('.bka-tile-light')).toBeVisible();
  await expect(sidebar.locator('.bka-tile-dark')).toBeHidden();
  await shot(page, 'bots-avatars-light');

  await setTheme(page, 'dark');
  await expect(sidebar.locator('.bka-tile-dark')).toBeVisible();
  await expect(sidebar.locator('.bka-tile-light')).toBeHidden();
  await shot(page, 'bots-avatars-dark');
  await setTheme(page, 'light');

  let release: () => void = () => undefined;
  const gate = new Promise<void>(resolve => {
    release = resolve;
  });
  await page.route(
    '**/api/platform-bots/bots/deploy-bot/messages',
    async route => {
      if (route.request().method() !== 'POST') {
        await route.continue();
        return;
      }
      await gate;
      await route.continue();
    },
  );
  await page.clock.install();

  await page.getByRole('textbox', { name: 'Mensagem' }).fill('ping avatar');
  await page.getByRole('button', { name: 'Enviar' }).click();
  const header = page.locator('.pb-chat-head svg.bka');
  await expect(header).toHaveAttribute('data-state', 'thinking');
  await expect(sidebar).toHaveAttribute('data-state', 'thinking');
  await shot(page, 'bots-avatars-thinking');
  release();
  await expect(header).toHaveAttribute('data-state', 'responding');
  await shot(page, 'bots-avatars-responding');
  await page.clock.runFor(500);
  await expect(page.getByText('ping avatar', { exact: true })).toBeVisible();
  await expect(header).toHaveAttribute('data-state', 'idle');
});

test('reduced motion holds the static thinking frame', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await openBots(page);
  let release: () => void = () => undefined;
  const gate = new Promise<void>(resolve => {
    release = resolve;
  });
  await page.route(
    '**/api/platform-bots/bots/deploy-bot/messages',
    async route => {
      if (route.request().method() !== 'POST') {
        await route.continue();
        return;
      }
      await gate;
      await route.continue();
    },
  );
  await page.getByRole('textbox', { name: 'Mensagem' }).fill('ping still');
  await page.getByRole('button', { name: 'Enviar' }).click();
  const held = page.locator('.pb-chat-head .bka-thinking[data-rm="true"]');
  await expect(held).toHaveCSS('opacity', '1');
  await expect(
    page.locator('.pb-chat-head .bka-thinking[data-rm="false"]').first(),
  ).toHaveCSS('opacity', '0');
  await expect(held).toHaveCSS('animation-name', 'none');
  release();
  await expect(page.getByText('ping still', { exact: true })).toBeVisible();
});

test('create dialog picks an avatar from the keyboard', async ({ page }) => {
  await openBots(page);
  await page.getByRole('button', { name: 'Novo bot' }).click();
  const automatic = page.getByRole('radio', { name: 'Automático' });
  await expect(automatic).toBeChecked();
  await automatic.focus();
  await page.keyboard.press('ArrowDown');
  await expect(page.getByRole('radio', { name: 'Antena' })).toBeChecked();
  await page.getByRole('radio', { name: 'Farol' }).check();
  await shot(page, 'bots-avatars-picker');
  await page.getByRole('textbox', { name: 'Nome' }).fill('Faroleiro');
  await page.getByRole('textbox', { name: 'Cargo' }).fill('Monitor');
  await page
    .getByRole('textbox', { name: 'Instruções' })
    .fill('Observa o sinal.');
  await page.getByRole('button', { name: 'Criar bot' }).click();
  const created = page.locator('.pb-bot', { hasText: 'Faroleiro' });
  await expect(created).toBeVisible();
  await expect(created.locator('svg.bka')).toHaveAttribute(
    'data-preset',
    'farol',
  );
});

test('renders a cluster-only AG-UI response, chart and per-user metrics preference (HTTP fixture)', async ({
  page,
}) => {
  const bot = {
    id: 'kagent:inspector',
    name: 'Inspector',
    runtime: 'ag-ui',
    status: 'unknown',
    role: 'dev / kagent',
    placement: { cluster: 'dev', namespace: 'kagent' },
    groupId: 'kagent',
    tools: [],
    unreadCount: 0,
  };
  const cluster = {
    clusterName: 'dev',
    configured: true,
    reachable: true,
    pods: [],
    agents: [{ name: 'inspector', namespace: 'kagent', kind: 'Agent' }],
    harnesses: [],
  };
  const response = {
    id: 'answer',
    botId: bot.id,
    author: 'bot',
    text: 'Os pedidos estão estáveis.',
    createdAt: '2026-12-19T00:00:00Z',
    attachments: [],
    reactions: [],
    activity: [],
    metrics: {
      firstTextMs: 125,
      elapsedMs: 2000,
      totalTokens: 120,
      inputTokens: 100,
      outputTokens: 20,
      calls: [
        { id: 'lookup', name: 'list_pods', status: 'returned', durationMs: 86 },
      ],
    },
    artifacts: [
      {
        id: 'plot',
        title: 'Pedidos por região',
        kind: 'chart',
        body: 'Pedidos',
        chart: {
          kind: 'bar',
          summary: 'Pedidos no último minuto',
          rows: [
            { label: 'Sul', value: 18 },
            { label: 'Norte', value: 12 },
          ],
        },
      },
    ],
  };
  let empty = false;
  await page.route('**/api/platform-bots/bots**', route =>
    route.fulfill({
      json: {
        items: empty ? [] : [bot],
        groups: [{ id: 'kagent', name: 'kagent' }],
        cluster: { ...cluster, agents: empty ? [] : cluster.agents },
      },
    }),
  );
  const unexpected: string[] = [];
  await page.route('**/api/platform-bots/bots/*/{read,messages}', route => {
    const request = route.request();
    if (request.method() !== 'POST' || !request.url().endsWith('/messages')) {
      unexpected.push(request.method() + ' ' + new URL(request.url()).pathname);
      return route.fulfill({ status: 405 });
    }
    return route.fulfill({
      status: 201,
      json: {
        userMessage: {
          ...response,
          id: 'question',
          author: 'user',
          text: request.postDataJSON().text,
          metrics: undefined,
          artifacts: [],
        },
        botMessage: response,
      },
    });
  });
  const ask = async () => {
    const input = page.getByRole('textbox', { name: 'Mensagem', exact: true });
    await input.fill('Pedidos por região?');
    await input.press('Enter');
    await expect(page.getByText(response.text, { exact: true })).toBeVisible();
  };
  await page.goto('/platform-bots');
  await loginAsGuest(page);
  await ask();
  const metrics = page.getByRole('region', { name: 'Execução da resposta' });
  await expect(metrics).toContainText('125 ms');
  await expect(metrics.locator('dd')).toHaveText([
    '120',
    '100 / 20',
    '10',
    '125 ms',
    '2 s',
  ]);
  await expect(page.getByTestId('bot-deploy-bot')).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Novo bot' })).toHaveCount(0);
  await page.getByText(/1 chamada de função/).click();
  await expect(metrics.getByText('list_pods')).toBeVisible();
  await page.getByRole('button', { name: 'Pedidos por região' }).click();
  await expect(page.getByRole('row', { name: 'Sul 18' })).toBeVisible();
  await page.keyboard.press('Escape');
  const toggle = page.getByRole('button', { name: 'Métricas' });
  await toggle.click();
  await expect(metrics).toHaveCount(0);
  await page.reload();
  await expect(toggle).toHaveAttribute('aria-pressed', 'false');
  await ask();
  await expect(metrics).toHaveCount(0);
  expect(unexpected).toEqual([]);
  await toggle.click();
  await page.setViewportSize({ width: 390, height: 844 });
  await expect(metrics).toBeVisible();
  await expect
    .poll(() => page.evaluate(() => document.documentElement.scrollWidth))
    .toBeLessThanOrEqual(390);
  empty = true;
  await page.reload();
  await expect(page.getByText('Nenhum agente no cluster')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Novo bot' })).toHaveCount(0);
});
