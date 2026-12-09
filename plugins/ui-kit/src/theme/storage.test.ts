import { applyThemeDocument, THEME_STYLE_ID } from './apply-theme';
import { cloneTheme } from './codec';
import { DEFAULT_THEME, PRESETS } from './presets';
import {
  installThemeBoot,
  readStoredTheme,
  THEME_KEY,
  themeWebStorageKey,
  writeStoredTheme,
  type ThemeStorage,
  type ThemeStorageSnapshot,
} from './storage';

const memoryStorage = (
  initial?: unknown,
): ThemeStorage & { values: Map<string, unknown> } => {
  const values = new Map<string, unknown>();
  if (initial !== undefined) values.set(THEME_KEY, initial);
  return {
    values,
    snapshot: <T>(key: string): ThemeStorageSnapshot<T> => {
      if (!values.has(key)) return { presence: 'absent' };
      return { presence: 'present', value: values.get(key) as T };
    },
    set: async <T>(key: string, data: T) => {
      values.set(key, data);
    },
  };
};

describe('theme storage', () => {
  afterEach(() => {
    document.getElementById(THEME_STYLE_ID)?.remove();
    localStorage.clear();
  });

  it('saves and restores a theme', async () => {
    const storage = memoryStorage();
    expect(readStoredTheme(storage.snapshot(THEME_KEY))).toBeUndefined();
    const aubergine = cloneTheme(PRESETS[1].theme);
    await writeStoredTheme(storage, aubergine);
    expect(readStoredTheme(storage.snapshot(THEME_KEY))).toEqual(aubergine);
  });

  it('ignores corrupt snapshots', () => {
    const storage = memoryStorage({ presetId: 'nope' });
    expect(readStoredTheme(storage.snapshot(THEME_KEY))).toBeUndefined();
  });

  it('mirrors a boot cache when storage does not write through', async () => {
    const storage = memoryStorage();
    const theme = cloneTheme(DEFAULT_THEME);
    theme.light = { ...theme.light, accent: '#0969da' };
    await writeStoredTheme(storage, theme);
    expect(storage.values.get(THEME_KEY)).toEqual(theme);
    expect(
      JSON.parse(localStorage.getItem(themeWebStorageKey()) ?? ''),
    ).toEqual(theme);

    localStorage.clear();
    expect(readStoredTheme(storage.snapshot(THEME_KEY))?.light.accent).toBe(
      '#0969da',
    );
    expect(localStorage.getItem(themeWebStorageKey())).toContain('#0969da');
  });

  it('boots from the WebStorage key before paint', () => {
    const theme = cloneTheme(DEFAULT_THEME);
    theme.light = { ...theme.light, accent: '#e01e5a' };
    localStorage.setItem(themeWebStorageKey(), JSON.stringify(theme));
    expect(themeWebStorageKey()).toBe('/theme-customizer/preferences');
    installThemeBoot();
    const css = document.getElementById(THEME_STYLE_ID)?.textContent ?? '';
    expect(css).toContain('#e01e5a');
    expect(css).toContain("[data-theme-mode='dark']");
    applyThemeDocument(DEFAULT_THEME);
  });
});
