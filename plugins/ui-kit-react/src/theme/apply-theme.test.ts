import {
  stopDocumentThemeModeSync,
  syncDocumentThemeMode,
  themeToCss,
} from './apply-theme';
import { DEFAULT_THEME } from './presets';
import type { PaletteKey, ThemePreferences } from './types';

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
    expect(css).toContain(`--devex-accent: ${DEFAULT_THEME.light.accent};`);
    expect(css).toContain(`--devex-accent: ${DEFAULT_THEME.dark.accent};`);
    expect(css).toContain(`--devex-surface: ${DEFAULT_THEME.light.surface};`);
    expect(css).toContain('--bui-accent-bg: var(--devex-accent);');
    expect(css).toContain('--bui-bg-neutral-1: var(--devex-surface);');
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

  it.each(['sidebar', 'sidebarText'] as const satisfies readonly PaletteKey[])(
    'rejects a hostile %s color before emitting CSS',
    key => {
      const evil = {
        ...DEFAULT_THEME,
        dark: {
          ...DEFAULT_THEME.dark,
          [key]: 'red; background: url(//e.co)',
        },
      } as ThemePreferences;
      expect(() => themeToCss(evil)).toThrow(
        new RegExp(`Invalid dark palette color ${key}`),
      );
      expect(() => themeToCss(evil)).not.toThrow(/e\.co/);
    },
  );
});

describe('syncDocumentThemeMode', () => {
  const originalMatchMedia = window.matchMedia;

  afterEach(() => {
    stopDocumentThemeModeSync();
    document.documentElement.removeAttribute('data-theme-mode');
    document.body.removeAttribute('data-theme-mode');
    window.matchMedia = originalMatchMedia;
  });

  it('stops the body observer and the color-scheme listener', async () => {
    const listeners = new Set<() => void>();
    window.matchMedia = ((query: string) => ({
      matches: false,
      media: query,
      addEventListener: (_type: string, listener: () => void) => {
        listeners.add(listener);
      },
      removeEventListener: (_type: string, listener: () => void) => {
        listeners.delete(listener);
      },
      dispatchEvent: () => false,
      onchange: null,
      addListener: () => undefined,
      removeListener: () => undefined,
    })) as unknown as typeof window.matchMedia;

    syncDocumentThemeMode();
    document.body.setAttribute('data-theme-mode', 'dark');
    await Promise.resolve();
    expect(document.documentElement.getAttribute('data-theme-mode')).toBe(
      'dark',
    );
    expect(listeners.size).toBe(1);

    stopDocumentThemeModeSync();
    document.body.setAttribute('data-theme-mode', 'light');
    await Promise.resolve();
    expect(document.documentElement.getAttribute('data-theme-mode')).toBe(
      'dark',
    );
    expect(listeners.size).toBe(0);
  });
});
