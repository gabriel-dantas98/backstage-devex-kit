import { expect, test, type Locator, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import fs from 'fs';
import path from 'path';
import { loginAsGuest } from './utils';

const cssVar = (page: Page, name: string, element: 'body' | 'html' = 'body') =>
  page.evaluate(
    ([prop, target]) => {
      const node = target === 'html' ? document.documentElement : document.body;
      return getComputedStyle(node).getPropertyValue(prop).trim().toLowerCase();
    },
    [name, element] as const,
  );

const fontFamily = (page: Page) =>
  page.evaluate(() => getComputedStyle(document.body).fontFamily.toLowerCase());

const expectAccessible = async (page: Page) => {
  const results = await new AxeBuilder({ page })
    .include('body')
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
    .analyze();
  expect(
    results.violations,
    JSON.stringify(results.violations, null, 2),
  ).toEqual([]);
};

const shot = async (page: Page, name: string, target?: Locator) => {
  const dir = process.env.THEME_SCREENSHOT_DIR;
  if (!dir) return;
  fs.mkdirSync(dir, { recursive: true });
  await (target ?? page).screenshot({ path: path.join(dir, `${name}.png`) });
};

const openCustomizer = async (page: Page) => {
  await page.goto('/theme-customizer');
  await loginAsGuest(page);
  await expect(page.getByTestId('theme-customizer')).toBeVisible();
};

test.describe('theme customizer', () => {
  test.use({ colorScheme: 'light' });

  test('the default home leaves the theme editor opt-in', async ({ page }) => {
    await page.goto('/');
    await loginAsGuest(page);
    await expect(
      page.getByRole('heading', { name: 'Developer home' }),
    ).toBeVisible();
    await expect(page.getByTestId('theme-customizer')).toHaveCount(0);
  });

  test('preset list, live accent, font, and html mode', async ({ page }) => {
    await openCustomizer(page);
    await expect(
      page
        .getByTestId('sidebar-root')
        .getByRole('link', { name: 'Theme', exact: true }),
    ).toBeVisible();
    await expect(page.getByRole('radio', { name: 'GitHub' })).toBeVisible();
    await expect(page.getByRole('radio', { name: 'Dracula' })).toBeVisible();
    await expect(page.getByRole('radio', { name: 'Catppuccin' })).toBeVisible();
    await shot(
      page,
      'customizer-presets-light',
      page.getByRole('radiogroup', { name: 'Presets' }),
    );

    await page.getByText('Dracula', { exact: true }).click();
    await expect(page.getByText('Inspired by Dracula (MIT).')).toBeVisible();
    await expect.poll(() => cssVar(page, '--bui-accent-bg')).toBe('#6c4bc0');

    await page.evaluate(() => {
      document.body.setAttribute('data-theme-mode', 'dark');
    });
    await expect
      .poll(() =>
        page.evaluate(() =>
          document.documentElement.getAttribute('data-theme-mode'),
        ),
      )
      .toBe('dark');
    await expect
      .poll(() => cssVar(page, '--bui-bg-app', 'html'))
      .toBe('#282a36');
    await expect
      .poll(() => cssVar(page, '--bui-accent-bg', 'html'))
      .toBe('#bd93f9');
    await shot(
      page,
      'customizer-presets-dark',
      page.getByRole('radiogroup', { name: 'Presets' }),
    );
    await page.evaluate(() => {
      document.body.setAttribute('data-theme-mode', 'light');
    });
    await expect
      .poll(() => cssVar(page, '--bui-bg-app', 'html'))
      .toBe('#f8f8f2');

    await page
      .getByRole('button', { name: 'Accent #e01e5a', exact: true })
      .click();
    await page.getByText('Atkinson Hyperlegible', { exact: true }).click();
    await expect.poll(() => cssVar(page, '--bui-accent-bg')).toBe('#e01e5a');
    await expect
      .poll(() => fontFamily(page))
      .toContain('atkinson hyperlegible');
  });

  test('save persists across reload and the pipelines page', async ({
    page,
  }) => {
    await openCustomizer(page);
    await page.getByText('GitHub', { exact: true }).click();
    await page
      .getByRole('button', { name: 'Accent #e01e5a', exact: true })
      .click();
    await page.getByText('Atkinson Hyperlegible', { exact: true }).click();
    await page.getByRole('button', { name: 'Save' }).click();
    await expect(page.getByTestId('theme-save-status')).toHaveText('Saved');

    await page.goto('/ui-kit/pipelines');
    await expect(page.getByText('api / build-and-test')).toBeVisible();
    await expect.poll(() => cssVar(page, '--bui-accent-bg')).toBe('#e01e5a');
    await expect
      .poll(() => fontFamily(page))
      .toContain('atkinson hyperlegible');
    await shot(page, 'app-custom-theme-light');

    await page.reload();
    await expect(page.getByText('api / build-and-test')).toBeVisible();
    await expect.poll(() => cssVar(page, '--bui-accent-bg')).toBe('#e01e5a');
    await expect
      .poll(() => fontFamily(page))
      .toContain('atkinson hyperlegible');
  });

  test('contrast warning blocks save until confirmed, and cancel restores', async ({
    page,
  }) => {
    await openCustomizer(page);
    await page.getByText('GitHub', { exact: true }).click();
    await page.getByRole('button', { name: 'Save' }).click();
    await expect(page.getByTestId('theme-save-status')).toHaveText('Saved');

    await page
      .getByRole('button', { name: 'Text #ffffff', exact: true })
      .click();
    await page
      .getByRole('button', { name: 'Background #ffffff', exact: true })
      .click();
    const warning = page.getByTestId('contrast-warning');
    await expect(warning).toBeVisible();
    await expect(warning).toHaveAttribute('data-severity', 'block');
    await expect(page.getByRole('button', { name: 'Save' })).toBeDisabled();
    await warning.scrollIntoViewIfNeeded();
    await shot(page, 'contrast-warning-light');

    await page.evaluate(() => {
      document.body.setAttribute('data-theme-mode', 'dark');
    });
    await expect(warning).toBeVisible();
    await warning.scrollIntoViewIfNeeded();
    await shot(page, 'contrast-warning-dark');

    await page.getByRole('button', { name: 'Cancel' }).click();
    await expect(warning).toHaveCount(0);
    await expect(page.getByLabel('Accent custom color')).toHaveValue('#0969da');
  });

  test('axe on the page in light mode', async ({ page }) => {
    await openCustomizer(page);
    await expectAccessible(page);
  });

  test('axe on the page in dark mode', async ({ page }) => {
    await page.emulateMedia({ colorScheme: 'dark' });
    await openCustomizer(page);
    await expect
      .poll(() =>
        page.evaluate(() =>
          document.documentElement.getAttribute('data-theme-mode'),
        ),
      )
      .toBe('dark');
    await expect(
      page.getByRole('radio', { name: 'Dark', exact: true }),
    ).toBeChecked();
    await expectAccessible(page);
    await page.goto('/ui-kit/pipelines');
    await expect(page.getByText('api / build-and-test')).toBeVisible();
    await shot(page, 'app-custom-theme-dark');
  });
});

test('theme editor fits the mobile viewport and expands the swatches', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await openCustomizer(page);
  await expect(page.getByTestId('theme-preview')).toContainText('payments-api');
  await page.getByRole('button', { name: 'Show all colors' }).click();
  await page.getByRole('button', { name: 'Accent #0b3a5b' }).click();
  await expect(page.getByLabel('Accent custom color')).toHaveValue('#0b3a5b');
  expect(
    await page.evaluate(() => document.body.scrollWidth),
  ).toBeLessThanOrEqual(390);
  await page.getByRole('button', { name: 'Show fewer colors' }).click();
  await page.getByRole('button', { name: 'Cancel' }).click();
  await expectAccessible(page);
});

test('applies custom styles to the rendered home and catalog after save and reload', async ({
  page,
}) => {
  await page.emulateMedia({ colorScheme: 'light' });
  await openCustomizer(page);
  await page.getByText('GitHub', { exact: true }).click();
  await page.getByRole('button', { name: 'Accent #007a5a' }).click();
  await page.getByText('Atkinson Hyperlegible', { exact: true }).click();
  await page.getByText('Compact', { exact: true }).click();
  await page.getByText('Square', { exact: true }).click();
  await page.getByRole('button', { name: 'Save', exact: true }).click();
  await expect(page.getByTestId('theme-save-status')).toHaveText('Saved');
  await page.getByRole('link', { name: 'Home', exact: true }).click();
  const checkPortal = async () => {
    const action = page.locator('.hub-heading a[href="/create"]');
    await expect(action).toHaveCSS('background-color', 'rgb(0, 122, 90)');
    await expect(action).toHaveCSS('border-radius', '0px');
    await expect(action).toHaveCSS('font-family', /Atkinson Hyperlegible/i);
    await expect(page.locator('.dx-portal-page')).toHaveCSS(
      'background-color',
      'rgb(255, 255, 255)',
    );
  };
  await expect(
    page.getByRole('heading', { name: 'Developer home' }),
  ).toBeVisible();
  await checkPortal();
  await expect(
    page.getByRole('region', { name: 'Software catalog' }),
  ).toHaveCSS('border-radius', '0px');
  await page.reload();
  await checkPortal();
  await page.goto('/catalog');
  await checkPortal();
  await page.goto('/ui-kit/service');
  await expect(page.locator('.hub-button.primary').first()).toHaveCSS(
    'background-color',
    'rgb(0, 122, 90)',
  );
});
