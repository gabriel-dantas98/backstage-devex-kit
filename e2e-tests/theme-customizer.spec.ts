import { expect, test, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import fs from 'fs';
import path from 'path';
import { loginAsGuest } from './utils';

const customizer = '[data-testid="theme-customizer"]';

const cssVar = (page: Page, name: string) =>
  page.evaluate(
    prop =>
      getComputedStyle(document.body)
        .getPropertyValue(prop)
        .trim()
        .toLowerCase(),
    name,
  );

const fontFamily = (page: Page) =>
  page.evaluate(() => getComputedStyle(document.body).fontFamily.toLowerCase());

const expectAccessible = async (page: Page) => {
  const results = await new AxeBuilder({ page }).include(customizer).analyze();
  expect(
    results.violations,
    JSON.stringify(results.violations, null, 2),
  ).toEqual([]);
};

const shot = async (page: Page, name: string) => {
  const dir = process.env.THEME_SCREENSHOT_DIR;
  if (!dir) return;
  fs.mkdirSync(dir, { recursive: true });
  await page.screenshot({
    path: path.join(dir, `${name}.png`),
  });
};

const ensureGuest = async (page: Page) => {
  const enter = page.getByRole('button', { name: 'Enter' });
  if (await enter.isVisible().catch(() => false)) {
    await loginAsGuest(page);
  }
};

test.use({ colorScheme: 'light' });

test('theme customizer previews, persists, and stays accessible', async ({
  page,
}) => {
  test.setTimeout(120_000);

  await page.goto('/theme-customizer');
  await loginAsGuest(page);
  await expect(page.getByTestId('theme-customizer')).toBeVisible();

  await expect(
    page
      .getByTestId('sidebar-root')
      .getByRole('link', { name: 'Theme', exact: true }),
  ).toBeVisible();
  await page.getByText('Aubergine', { exact: true }).click();
  await expect.poll(() => cssVar(page, '--bui-accent-bg')).toBe('#1164a3');
  await shot(page, 'customizer-preset-light');
  await page.evaluate(() => {
    document.body.setAttribute('data-theme-mode', 'dark');
  });
  await expect.poll(() => cssVar(page, '--bui-bg-app')).toBe('#1a1d21');
  await shot(page, 'customizer-preset-dark');
  await page.evaluate(() => {
    document.body.setAttribute('data-theme-mode', 'light');
  });
  await expect.poll(() => cssVar(page, '--bui-bg-app')).toBe('#ffffff');

  await page
    .getByRole('button', { name: 'Accent #e01e5a', exact: true })
    .click();
  await page.getByText('Atkinson Hyperlegible', { exact: true }).click();
  await page.getByText('Dark', { exact: true }).click();
  await page
    .getByRole('button', { name: 'Accent #e01e5a', exact: true })
    .click();
  await page.getByText('Light', { exact: true }).click();

  await expect.poll(() => cssVar(page, '--bui-accent-bg')).toBe('#e01e5a');
  await expect.poll(() => fontFamily(page)).toContain('atkinson hyperlegible');

  await page.getByRole('button', { name: 'Save' }).click();
  await page.goto('/ui-kit/pipelines');
  await ensureGuest(page);
  await expect(page.getByText('api / build-and-test')).toBeVisible();
  await expect.poll(() => cssVar(page, '--bui-accent-bg')).toBe('#e01e5a');
  await expect.poll(() => fontFamily(page)).toContain('atkinson hyperlegible');
  await shot(page, 'app-custom-theme-light');

  await page.goto('/theme-customizer');
  await ensureGuest(page);
  await page.reload();
  await ensureGuest(page);
  await expect(page.getByTestId('theme-customizer')).toBeVisible();
  await expect.poll(() => cssVar(page, '--bui-accent-bg')).toBe('#e01e5a');
  await expect.poll(() => fontFamily(page)).toContain('atkinson hyperlegible');
  await expectAccessible(page);

  await page.getByRole('button', { name: 'Text #ffffff', exact: true }).click();
  await page
    .getByRole('button', { name: 'Background #ffffff', exact: true })
    .click();
  await expect(page.getByTestId('contrast-warning')).toBeVisible();
  await expect(page.getByTestId('contrast-warning')).toHaveAttribute(
    'data-severity',
    'block',
  );
  await page.getByTestId('contrast-warning').scrollIntoViewIfNeeded();
  await shot(page, 'contrast-warning-light');

  await page.evaluate(() => {
    document.body.setAttribute('data-theme-mode', 'dark');
  });
  await expect(page.getByTestId('contrast-warning')).toBeVisible();
  await page.getByTestId('contrast-warning').scrollIntoViewIfNeeded();
  await shot(page, 'contrast-warning-dark');
  await page.evaluate(() => {
    document.body.setAttribute('data-theme-mode', 'light');
  });
  await page.getByRole('button', { name: 'Cancel' }).click();

  await page.emulateMedia({ colorScheme: 'dark' });
  await page.reload();
  await ensureGuest(page);
  await expect(page.getByTestId('theme-customizer')).toBeVisible();
  await expect.poll(() => cssVar(page, '--bui-accent-bg')).toBe('#e01e5a');
  await expect.poll(() => cssVar(page, '--bui-bg-app')).toBe('#1a1d21');
  await expectAccessible(page);

  await page.goto('/ui-kit/pipelines');
  await ensureGuest(page);
  await expect(page.getByText('api / build-and-test')).toBeVisible();
  await expect.poll(() => cssVar(page, '--bui-accent-bg')).toBe('#e01e5a');
  await shot(page, 'app-custom-theme-dark');
});
