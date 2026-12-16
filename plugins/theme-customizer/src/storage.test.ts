import {
  applyThemeDocument,
  THEME_STYLE_ID,
} from '@devex-kit/backstage-plugin-ui-kit-react';
import { cloneTheme } from '@devex-kit/backstage-plugin-ui-kit-react';
import {
  DEFAULT_THEME,
  PRESETS,
} from '@devex-kit/backstage-plugin-ui-kit-react';
import {
  GUEST_THEME_USER,
  installThemeBoot,
  readStoredTheme,
  setThemeBootUser,
  THEME_KEY,
  themeBootUser,
  themeWebStorageKey,
  watchThemeBootUser,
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
    sessionStorage.clear();
    setThemeBootUser(GUEST_THEME_USER);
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

  it('drops the boot cache and the injected style when a snapshot fails the schema', () => {
    const theme = cloneTheme(DEFAULT_THEME);
    theme.light = { ...theme.light, accent: '#0969da' };
    applyThemeDocument(theme);
    localStorage.setItem(themeWebStorageKey(), JSON.stringify(theme));
    expect(document.getElementById(THEME_STYLE_ID)).not.toBeNull();

    const storage = memoryStorage({ presetId: 'nope' });
    expect(readStoredTheme(storage.snapshot(THEME_KEY))).toBeUndefined();
    expect(document.getElementById(THEME_STYLE_ID)).toBeNull();
    expect(localStorage.getItem(themeWebStorageKey())).toBeNull();
  });

  it('keeps each signed-in user on their own boot cache', async () => {
    const alice = cloneTheme(DEFAULT_THEME);
    alice.light = { ...alice.light, accent: '#0969da' };
    setThemeBootUser('user:default/alice');
    await writeStoredTheme(memoryStorage(), alice);
    expect(themeWebStorageKey()).toBe(
      'user:default/alice/theme-customizer/preferences',
    );
    expect(localStorage.getItem(themeWebStorageKey())).toContain('#0969da');
    expect(
      localStorage.getItem(themeWebStorageKey(GUEST_THEME_USER)),
    ).toBeNull();

    installThemeBoot();
    expect(document.getElementById(THEME_STYLE_ID)?.textContent).toContain(
      '#0969da',
    );

    setThemeBootUser('user:default/bob');
    installThemeBoot();
    expect(document.getElementById(THEME_STYLE_ID)).toBeNull();
    expect(
      localStorage.getItem(themeWebStorageKey('user:default/alice')),
    ).toContain('#0969da');
  });

  it('stores every guest identity on the empty boot key', async () => {
    expect(themeWebStorageKey('user:default/guest')).toBe(
      '/theme-customizer/preferences',
    );
    expect(themeWebStorageKey('user:development/guest')).toBe(
      '/theme-customizer/preferences',
    );
    expect(themeWebStorageKey('user:default/alice')).toBe(
      'user:default/alice/theme-customizer/preferences',
    );

    const theme = cloneTheme(DEFAULT_THEME);
    theme.light = { ...theme.light, accent: '#bd93f9' };
    setThemeBootUser('user:development/guest');
    await writeStoredTheme(memoryStorage(), theme);
    expect(themeBootUser()).toBe('user:development/guest');
    expect(localStorage.getItem('/theme-customizer/preferences')).toContain(
      '#bd93f9',
    );
    expect(
      localStorage.getItem(
        'user:development/guest/theme-customizer/preferences',
      ),
    ).toBeNull();
  });

  it('clears the injected style when the snapshot is absent', () => {
    const theme = cloneTheme(DEFAULT_THEME);
    theme.light = { ...theme.light, accent: '#0969da' };
    applyThemeDocument(theme);
    localStorage.setItem(themeWebStorageKey(), JSON.stringify(theme));
    expect(document.getElementById(THEME_STYLE_ID)).not.toBeNull();

    expect(readStoredTheme({ presence: 'absent' })).toBeUndefined();
    expect(document.getElementById(THEME_STYLE_ID)).toBeNull();
    expect(localStorage.getItem(themeWebStorageKey())).toBeNull();
  });

  it('switches the boot user when the window regains focus', async () => {
    const identity = {
      getBackstageIdentity: jest
        .fn()
        .mockResolvedValueOnce({ userEntityRef: 'user:default/alice' })
        .mockResolvedValueOnce({ userEntityRef: 'user:development/guest' }),
    };
    const seen: string[] = [];
    const stop = watchThemeBootUser(identity, userRef => {
      seen.push(userRef);
    });
    await Promise.resolve();
    await Promise.resolve();
    expect(seen).toEqual(['user:default/alice']);
    expect(themeBootUser()).toBe('user:default/alice');

    window.dispatchEvent(new Event('focus'));
    await Promise.resolve();
    await Promise.resolve();
    expect(seen).toEqual(['user:default/alice', 'user:development/guest']);
    expect(themeBootUser()).toBe('user:development/guest');
    expect(themeWebStorageKey()).toBe('/theme-customizer/preferences');

    stop();
    window.dispatchEvent(new Event('focus'));
    await Promise.resolve();
    await Promise.resolve();
    expect(identity.getBackstageIdentity).toHaveBeenCalledTimes(2);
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
