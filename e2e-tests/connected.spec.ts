import { test, expect } from '@playwright/test';
import { loginAsGuest } from './utils';
import { expectNoSeriousA11yViolations } from './a11y';

const service = {
  id: 'orders',
  name: 'orders-api',
  owner: 'Checkout',
  environment: 'staging',
  sources: ['kubernetes', 'argo', 'loki', 'tempo', 'github'],
};
const traceId = '1234567890abcdef1234567890abcdef';
const deployment = {
  name: 'orders-api',
  namespace: 'checkout',
  desired: 5,
  ready: 4,
  updated: 5,
  images: ['orders:v6'],
};

test('filters configured services, isolates failures and follows log evidence', async ({
  page,
}) => {
  let requests = 0;
  await page.route('**/api/ui-kit/services**', route => {
    const path = new URL(route.request().url()).pathname.split('/services')[1];
    switch (path) {
      case '':
        return route.fulfill({ json: [service] });
      case '/orders/kubernetes':
        return route.fulfill({ json: deployment });
      case '/orders/argo':
        requests++;
        if (requests === 1)
          return route.fulfill({ status: 502, body: 'never echo this' });
        return route.fulfill({
          json: {
            name: 'orders',
            sync: 'Synced',
            health: 'Healthy',
            revision: '41a3f07',
          },
        });
      case '/orders/loki':
        return route.fulfill({
          json: [
            {
              id: 'abc',
              timestamp: '2026-06-18T08:12:30Z',
              level: 'warn',
              message: 'slow checkout',
              service: 'orders-api',
              metadata: { trace_id: traceId },
            },
          ],
        });
      case `/orders/tempo/${traceId}`:
        return route.fulfill({
          json: {
            id: traceId,
            spans: [
              {
                id: 'span',
                operation: 'Get orders',
                service: 'orders-api',
                status: 'ok',
                startMs: 0,
                durationMs: 30,
              },
            ],
          },
        });
      case '/orders/github':
        return route.fulfill({
          json: {
            repository: 'acme/orders',
            number: 21,
            state: 'open',
            title: 'Retry checkout',
            source: 'retry',
            target: 'main',
            author: 'dev',
            partial: true,
            files: [],
            description:
              '**Intent**\n\n![pixel](https://example.invalid/pixel.png)',
          },
        });
      default:
        return route.abort();
    }
  });
  await page.goto('/ui-kit/service?service=orders');
  await loginAsGuest(page);
  await expect(page.getByText('4 / 5 ready')).toBeVisible();
  await expect(page.getByRole('alert')).toContainText('Argo CD unavailable');
  await expect(page.locator('body')).not.toContainText('never echo this');
  await expect(page.getByText('Demo data')).toHaveCount(0);
  await expect(
    page.getByRole('button', { name: 'Draft investigation' }),
  ).toHaveCount(0);
  await page.getByRole('button', { name: 'Refresh Argo CD' }).click();
  await expect(page.getByText('Synced')).toBeVisible();
  await expectNoSeriousA11yViolations(page);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.getByRole('button', { name: 'Logs', exact: true }).click();
  await expect(page.getByText('Snapshot')).toBeVisible();
  await page.getByRole('button', { name: /slow checkout/ }).click();
  await page.getByRole('button', { name: 'Open trace' }).click();
  await expect(
    page.getByRole('region', { name: `Trace ${traceId}` }),
  ).toContainText('Get orders');
  await page.getByRole('button', { name: 'Pull request', exact: true }).click();
  await expect(page.getByText(/Partial preview/)).toBeVisible();
  await expect(page.locator('.dx-pr-overview strong')).toHaveText('Intent');
  await expect(page.locator('.dx-pr-overview img')).toHaveCount(0);
  await page.getByRole('combobox', { name: 'Service' }).selectOption('');
  await expect(page.getByText('Demo data')).toBeVisible();
});

test('never substitutes sample data for a forbidden connected URL', async ({
  page,
}) => {
  await page.route('**/api/ui-kit/services', route =>
    route.fulfill({ json: [] }),
  );
  await page.goto('/ui-kit/service?service=hidden&view=logs');
  await loginAsGuest(page);
  await expect(page.getByRole('alert')).toHaveText(
    'Service unavailable or access denied.',
  );
  await expect(page.getByRole('heading', { name: 'payments-api' })).toHaveCount(
    0,
  );
  await expect(
    page.getByRole('searchbox', { name: 'Search logs' }),
  ).toHaveCount(0);
});

test('connects only the configured catalog entity and keeps its URL', async ({
  page,
}) => {
  await page.route('**/api/ui-kit/services', route =>
    route.fulfill({
      json: [{ ...service, id: 'devex-kit', sources: ['kubernetes'] }],
    }),
  );
  await page.route('**/api/ui-kit/services/devex-kit/kubernetes', route =>
    route.fulfill({ json: deployment }),
  );
  await page.goto('/catalog/default/component/backstage-devex-kit');
  await loginAsGuest(page);
  await expect(page.getByRole('region', { name: 'Kubernetes' })).toContainText(
    '4 / 5 ready',
  );
  await expect(page.getByRole('heading', { level: 1 })).toHaveCount(1);
  await page.getByRole('button', { name: 'Overview' }).click();
  await expect(page).toHaveURL(
    /\/catalog\/default\/component\/backstage-devex-kit\?view=overview$/,
  );
  await expect(page.getByText('Demo data')).toHaveCount(0);
});
