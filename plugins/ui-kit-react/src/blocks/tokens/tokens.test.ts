import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { contrastRatio } from '../../theme/contrast';

const css = readFileSync(resolve(__dirname, 'tokens.css'), 'utf8');

const palette = (selector: string) => {
  const body = css.split(`${selector} {`)[1].split('}')[0];
  return Object.fromEntries(
    [...body.matchAll(/--devex-([\w-]+):\s*(#[0-9a-f]{6});/g)].map(m => [
      m[1],
      m[2],
    ]),
  );
};
const light = palette("[data-theme-mode='light']");
const dark = palette("[data-theme-mode='dark']");

describe('design tokens', () => {
  it('stay below the theme layer so a saved theme wins', () => {
    expect(css).toContain('@layer tokens {');
    expect(css).not.toContain('var(--bui-');
  });

  it('define the same colors in both modes', () => {
    expect(Object.keys(dark).sort()).toEqual(Object.keys(light).sort());
  });

  it.each([
    ['light', light],
    ['dark', dark],
  ])('keep readable contrast in %s mode', (_mode, colors) => {
    for (const background of [colors.surface, colors['surface-raised']]) {
      expect(contrastRatio(colors.text, background)).toBeGreaterThanOrEqual(
        4.5,
      );
      expect(
        contrastRatio(colors['text-muted'], background),
      ).toBeGreaterThanOrEqual(4.5);
      // Focus rings and status dots are graphics, which need 3:1.
      for (const name of ['focus', 'danger', 'success', 'info', 'warning']) {
        expect(contrastRatio(colors[name], background)).toBeGreaterThanOrEqual(
          3,
        );
      }
    }
    for (const background of [colors.accent, colors['accent-hover']]) {
      expect(
        contrastRatio(colors['accent-fg'], background),
      ).toBeGreaterThanOrEqual(4.5);
    }
  });
});
