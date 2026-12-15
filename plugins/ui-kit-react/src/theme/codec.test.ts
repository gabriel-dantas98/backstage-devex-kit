import {
  THEME_INPUT_MAX,
  parseThemeInput,
  serializeTheme,
  serializeThemeJson,
  ThemeParseError,
  tryParseThemeInput,
} from './codec';
import { DEFAULT_THEME } from './presets';
import type { ThemePreferences } from './types';

describe('theme codec', () => {
  it('round-trips the share string and JSON', () => {
    const encoded = serializeTheme(DEFAULT_THEME);
    const parsed = parseThemeInput(encoded, DEFAULT_THEME, 'light');
    expect(parsed.light).toEqual(DEFAULT_THEME.light);
    expect(parsed.dark).toEqual(DEFAULT_THEME.dark);
    expect(parsed.fontId).toBe(DEFAULT_THEME.fontId);
    expect(parsed.fontScale).toBe(DEFAULT_THEME.fontScale);
    expect(parsed.radius).toBe(DEFAULT_THEME.radius);
    expect(parsed.density).toBe(DEFAULT_THEME.density);
    expect(serializeTheme(parsed)).toBe(encoded);

    const fromJson = parseThemeInput(
      serializeThemeJson(DEFAULT_THEME),
      DEFAULT_THEME,
      'dark',
    );
    expect(fromJson).toEqual(DEFAULT_THEME);
  });

  it('accepts short hex and a 6-color string for one mode', () => {
    const next = parseThemeInput(
      '#fff,#111,#222,#eee,#333,#abc',
      DEFAULT_THEME,
      'dark',
    );
    expect(next.presetId).toBe('custom');
    expect(next.light).toEqual(DEFAULT_THEME.light);
    expect(next.dark).toEqual({
      accent: '#ffffff',
      background: '#111111',
      surface: '#222222',
      text: '#eeeeee',
      sidebar: '#333333',
      sidebarText: '#aabbcc',
    });
    expect(next.fontId).toBe(DEFAULT_THEME.fontId);
  });

  it('rejects garbage, unknown fonts, and bad JSON', () => {
    expect(() => parseThemeInput('nope', DEFAULT_THEME, 'light')).toThrow(
      ThemeParseError,
    );
    expect(() =>
      parseThemeInput(
        serializeTheme({
          ...DEFAULT_THEME,
          fontId: 'comic-sans' as ThemePreferences['fontId'],
        }),
        DEFAULT_THEME,
        'light',
      ),
    ).toThrow(ThemeParseError);
    const failed = tryParseThemeInput('{', DEFAULT_THEME, 'light');
    expect(failed).toEqual({
      ok: false,
      error: expect.stringMatching(/JSON/i),
    });
  });

  it('rejects a preset id that could break out of a CSS comment', () => {
    const payload = '*/@import url(//e.co/a);/*';
    const body = JSON.stringify({ ...DEFAULT_THEME, presetId: payload });
    expect(() => parseThemeInput(body, DEFAULT_THEME, 'light')).toThrow(
      ThemeParseError,
    );
  });

  it('rejects input over 2 KB', () => {
    expect(() =>
      parseThemeInput('x'.repeat(THEME_INPUT_MAX + 1), DEFAULT_THEME, 'light'),
    ).toThrow(/2048/);
  });

  it('normalizes uppercase hex in JSON', () => {
    const json = serializeThemeJson(DEFAULT_THEME).replace(
      /#[0-9a-f]{6}/gu,
      value => value.toUpperCase(),
    );
    expect(json).toContain('#1F5493');
    const parsed = parseThemeInput(json, DEFAULT_THEME, 'light');
    expect(parsed.light).toEqual(DEFAULT_THEME.light);
    expect(parsed.dark).toEqual(DEFAULT_THEME.dark);
  });
});
