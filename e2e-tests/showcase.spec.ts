import { test, expect, type Page } from '@playwright/test';
import { expectNoSeriousA11yViolations } from './a11y';
import { loginAsGuest } from './utils';

const click = (page: Page, name: string | RegExp) =>
  page.getByRole('button', { name, exact: typeof name === 'string' }).click();

test('follows a latency incident into a trace and prepares a handoff', async ({
  page,
}) => {
  await page.goto('/ui-kit/service');
  await loginAsGuest(page);
  await expect(
    page.getByRole('heading', { name: 'payments-api' }),
  ).toBeVisible();
  await expectNoSeriousA11yViolations(page);
  await click(page, 'Inspect logs');
  await page.getByRole('searchbox', { name: 'Search logs' }).fill('504');
  await click(page, /504.*upstream timeout/);
  await click(page, 'Open trace');
  await expect(
    page.getByRole('region', { name: 'Trace ea1d0c44' }),
  ).toContainText('Upstream timeout');
  await expect(page).toHaveURL(/view=trace/);
  await click(page, 'Draft investigation');
  const draft = page.getByRole('textbox', { name: 'Mensagem' });
  await expect(draft).toHaveValue(/payments-api.*production/);
  await expect(draft).toHaveValue(/trace ea1d0c44/);
  expect(page.url()).not.toContain('ea1d0c44');
});

test('switches between a review, test report and local manifest on mobile', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/ui-kit/service?view=changes');
  await loginAsGuest(page);
  await click(page, /Files changed/);
  await click(page, 'Split');
  await expect(page.getByRole('button', { name: 'Split' })).toHaveAttribute(
    'aria-pressed',
    'true',
  );
  await click(page, 'Review tests');
  await expect(page.getByText(/Checkout retries/i).first()).toBeVisible();
  await click(page, 'YAML');
  const editor = page.getByRole('textbox', { name: 'deployment.yaml' });
  await editor.fill('replicas: 4');
  await click(page, 'Delivery');
  await click(page, 'Deployment YAML');
  await expect(editor).toHaveValue('replicas: 4');
  await expectNoSeriousA11yViolations(page);
});

test('finds an example, opens its source and downloads a local scaffold', async ({
  page,
}) => {
  await page.goto('/ui-kit/showcase');
  await loginAsGuest(page);
  await expect(
    page.getByRole('heading', { name: 'Service grid' }),
  ).toBeVisible();
  await expectNoSeriousA11yViolations(page);
  await page.getByRole('searchbox', { name: 'Find example' }).fill('icon pack');
  await click(page, 'Icon pack');
  await click(page, 'Code');
  await expect(page.locator('.hub-code')).toContainText('<IconGallery />');
  await click(page, 'Preview');
  await expect(
    page.getByRole('searchbox', { name: 'Search icons' }),
  ).toBeVisible();
  await click(page, 'Developer hub');
  await click(page, 'Service catalog');
  await click(page, 'New service');
  await click(page, 'Infrastructure');
  const download = page.waitForEvent('download');
  await page.getByRole('link', { name: 'Download YAML' }).click();
  expect((await download).suggestedFilename()).toBe(
    'infrastructure-request.yaml',
  );
});
