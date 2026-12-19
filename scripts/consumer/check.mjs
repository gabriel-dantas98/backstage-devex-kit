import { chromium, expect } from '@playwright/test';
const browser = await chromium.launch();
try {
  const page = await browser.newPage({ baseURL: 'http://localhost:3016' });
  const failures = [];
  page.on('pageerror', e => failures.push(e.name));
  page.on('response', r => {
    const url = new URL(r.url());
    if (
      r.status() >= 400 &&
      /^\/api\/(ui-kit|platform-bots)\//.test(url.pathname)
    )
      failures.push(url.pathname);
  });
  const heading = name =>
    expect(
      page.getByRole('heading', { name, exact: true }).first(),
    ).toBeVisible({ timeout: 15000 });
  let widgetRequests = 0;
  // Keep the scaffold's external joke widget local, even on initial load.
  await page.route('https://official-joke-api.appspot.com/**', r => {
    widgetRequests++;
    return r.fulfill({
      json: {
        setup: 'Local test ' + widgetRequests,
        punchline: 'Widget mounted',
      },
    });
  });
  await page.goto('/');
  await page.getByRole('button', { name: 'Enter', exact: true }).click();
  await heading('Developer home');
  // Compiled CSS is injected by side-effect modules in the tarballs.
  // If tree-shaking drops them, both navigation layouts are visible.
  const desktop = page.getByRole('navigation', { name: 'Main navigation' });
  const mobile = page.getByRole('button', { name: 'Menu', exact: true });
  await expect(desktop).toBeVisible();
  await expect(mobile).toBeHidden();
  await page.setViewportSize({ width: 390, height: 844 });
  await expect(desktop).toBeHidden();
  await expect(mobile).toBeVisible();
  await page.setViewportSize({ width: 1280, height: 800 });
  await expect(desktop).toBeVisible();
  console.log('Responsive navigation switched between desktop and mobile.');
  await expect(
    page.getByRole('link', { name: 'Create', exact: true }),
  ).toHaveAttribute('href', '/create');
  await expect(page.getByRole('link', { name: 'Compare demos' })).toHaveCount(
    0,
  );
  expect(widgetRequests).toBe(0);
  await page.getByText('My widgets', { exact: true }).click();
  await expect(
    page.getByText('Local test', { exact: false }).first(),
  ).toBeVisible({ timeout: 10000 });
  const mounted = widgetRequests;
  expect(mounted).toBeGreaterThan(0);
  const widgets = page.getByText('My widgets', { exact: true });
  await widgets.click();
  await expect(
    page.getByText('Local test', { exact: false }).first(),
  ).toBeHidden();
  await widgets.click();
  await expect(
    page.getByText('Local test ' + mounted, { exact: false }).first(),
  ).toBeVisible();
  expect(widgetRequests).toBe(mounted);
  console.log(
    'Home retained the scaffold widget (external joke API intercepted).',
  );
  const servicesResponse = page.waitForResponse(
    r =>
      new URL(r.url()).pathname === '/api/ui-kit/services' &&
      r.request().method() === 'GET',
  );
  await page.goto('/ui-kit/service');
  const services = await servicesResponse;
  expect(services.status()).toBe(200);
  expect(Array.isArray(await services.json())).toBe(true);
  console.log('Guest GET /api/ui-kit/services returned 200 and a JSON array.');
  for (const [path, title] of [
    ['/catalog', 'Software catalog'],
    ['/create', 'Create'],
    ['/docs', 'Docs'],
    ['/theme-customizer', 'Theme'],
    ['/ui-kit/pipelines', 'Pipelines'],
  ]) {
    await page.goto(path);
    await heading(title);
    console.log('Guest', path, title);
  }
  await page.getByRole('button', { name: /Failed 1/ }).click();
  await page.getByRole('button', { name: 'Investigate' }).click();
  await expect(page.getByRole('textbox', { name: 'Mensagem' })).toHaveValue(
    /feat\/home · commit 9f8e7d6/,
  );
  await expect(page.getByTestId('chat-log')).not.toContainText('9f8e7d6');
  console.log('Investigate opened the unsent draft in Platform Bots.');
  await page.goto('/platform-bots');
  await heading('Platform Bots');
  await expect(
    page.getByRole('button', { name: 'Deploy', exact: true }).first(),
  ).toBeVisible();
  for (const ext of ['gif', 'mp4', 'vtt']) {
    const result = await page.request.get(
      'http://localhost:7016/api/platform-bots/media/rollout.' + ext,
    );
    expect(result.ok()).toBe(true);
  }
  expect(failures).toEqual([]);
  console.log(
    'Packaged media returned 200. No DevEx API failures or page errors.',
  );
} finally {
  await browser.close();
}
