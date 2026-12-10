import { themeToCss } from './apply-theme';
import { DEFAULT_THEME } from './presets';
import type { ThemePreferences } from './types';

describe('themeToCss', () => {
  it('sets both palettes, the font, and the shell overrides in the theme layer', () => {
    const css = themeToCss({
      ...DEFAULT_THEME,
      fontId: 'atkinson-hyperlegible',
      fontScale: 'lg',
      radius: 'none',
      density: 'compact',
    });
    expect(css.startsWith('@layer theme')).toBe(true);
    expect(css).toContain("[data-theme-mode='light']");
    expect(css).toContain("[data-theme-mode='dark']");
    expect(css).toContain(`--bui-accent-bg: ${DEFAULT_THEME.light.accent};`);
    expect(css).toContain(`--bui-accent-bg: ${DEFAULT_THEME.dark.accent};`);
    expect(css).toContain('Atkinson Hyperlegible');
    expect(css).toContain('JetBrains Mono');
    expect(css).toContain('--bui-space: 0.2rem;');
    expect(css).toContain('--bui-radius-3: 0px;');
    expect(css).toContain('calc(0.875rem * 1.125)');
    expect(css).toContain('prefers-reduced-motion: reduce');
    expect(css).toContain('BackstageSidebar-drawer');
    expect(css).not.toContain(DEFAULT_THEME.presetId);
  });

  it('does not interpolate presetId, so a hostile id cannot inject CSS', () => {
    const evil = {
      ...DEFAULT_THEME,
      presetId: '*/@import url(//e.co/a);/*',
    } as ThemePreferences;
    const css = themeToCss(evil);
    expect(css).not.toContain('@import');
    expect(css).not.toContain('e.co');
    expect(css).not.toContain('*/');
  });

  it('rejects a palette color that is not #rrggbb before emitting CSS', () => {
    const evil = {
      ...DEFAULT_THEME,
      light: {
        ...DEFAULT_THEME.light,
        accent: 'red; } body { background: url(//e.co) }',
      },
    } as ThemePreferences;
    expect(() => themeToCss(evil)).toThrow(
      /Invalid light palette color accent/,
    );
  });
});
