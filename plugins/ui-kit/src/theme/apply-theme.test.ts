import { THEME_STYLE_ID, themeToCss } from './apply-theme';
import { DEFAULT_THEME } from './presets';

describe('themeToCss', () => {
  it('sets both palettes, the font, and the shell overrides', () => {
    const css = themeToCss({
      ...DEFAULT_THEME,
      fontId: 'atkinson-hyperlegible',
      fontScale: 'lg',
      radius: 'none',
      density: 'compact',
    });
    expect(css).toContain(':root');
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
    expect(css).not.toContain(THEME_STYLE_ID);
  });
});
