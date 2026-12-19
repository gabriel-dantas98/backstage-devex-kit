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

test('renders an intercepted report plan and only sends the prompt on opt-in', async ({
  page,
}) => {
  const calls: string[] = [];
  await page.route('**/api/ui-kit/reports/status', route =>
    route.fulfill({ json: { enabled: true } }),
  );
  await page.route('**/api/ui-kit/reports/plan', route => {
    calls.push(route.request().postData() ?? '');
    return route.fulfill({
      json: {
        reports: [
          { group: 'type', production: true, services: true, view: 'total' },
          { group: 'owner', production: false, services: true, view: 'table' },
          {
            group: 'lifecycle',
            production: false,
            services: false,
            view: 'bars',
          },
        ],
      },
    });
  });
  await page.goto('/?reports=1');
  await loginAsGuest(page);
  const panel = page.getByRole('region', { name: 'My reports' });
  await panel.getByRole('button', { name: 'Catalog overview' }).click();
  await expect(panel.getByRole('table')).toBeVisible();
  expect(calls).toEqual([]);
  await panel.getByRole('button', { name: 'Close preview' }).click();
  await panel.getByRole('checkbox', { name: 'Use OpenRouter Free' }).check();
  const prompt =
    'Quantos serviços estão em produção? Liste os totais por equipe e compare o ciclo de vida.';
  await panel.getByRole('textbox', { name: 'Report request' }).fill(prompt);
  await panel.getByRole('button', { name: 'Generate report' }).click();
  await expect(panel.getByRole('article')).toHaveCount(3);
  await expect(panel.getByRole('table')).toContainText('team-payments');
  await expect(
    panel
      .getByRole('article', { name: 'Services in production', exact: true })
      .getByText('4', { exact: true }),
  ).toBeVisible();
  await expect(panel.getByRole('list')).toContainText('experimental');
  expect(calls).toEqual([JSON.stringify({ prompt })]);
  await panel
    .getByRole('article', { name: 'Services by owner' })
    .getByRole('button', { name: 'Pin to home' })
    .click();
  await expect(panel.getByText(/Pinned/)).toBeVisible();
  await page.reload();
  await expect(panel.getByRole('table')).toContainText('team-payments');
  await expect(panel.getByRole('article')).toHaveCount(1);
  expect(calls).toHaveLength(1);
});
