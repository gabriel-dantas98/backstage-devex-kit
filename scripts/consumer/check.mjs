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
  await page.goto('/');
  await page.getByRole('button', { name: 'Enter', exact: true }).click();
  await heading('Developer home');
  await expect(
    page.getByRole('link', { name: 'Create', exact: true }),
  ).toHaveAttribute('href', '/create');
  await expect(page.getByRole('link', { name: 'Compare demos' })).toHaveCount(
    0,
  );
  // The generated Home ships with an external joke widget. Keep this test local.
  await page.route('https://official-joke-api.appspot.com/**', r =>
    r.fulfill({ json: { setup: 'Local test', punchline: 'Widget mounted' } }),
  );
  await page.getByText('My widgets', { exact: true }).click();
  await expect(
    page.getByText('Local test', { exact: false }).first(),
  ).toBeVisible({ timeout: 10000 });
  console.log(
    'Home retained the scaffold widget (external joke API intercepted).',
  );
  for (const [path, title] of [
    ['/catalog', 'Software catalog'],
    ['/create', 'Create'],
    ['/docs', 'Docs'],
    ['/ui-kit/pipelines', 'Pipelines'],
    ['/theme-customizer', 'Theme'],
    ['/platform-bots', 'Platform Bots'],
  ]) {
    await page.goto(path);
    await heading(title);
    console.log('Guest', path, title);
  }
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
