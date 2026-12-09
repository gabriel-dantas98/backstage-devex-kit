import { applyThemeDocument } from './apply-theme';
import { cloneTheme, themeSchema } from './codec';
import type { ThemePreferences } from './types';

export const THEME_BUCKET = 'theme-customizer';
export const THEME_KEY = 'preferences';

/**
 * localStorage key used by Backstage `WebStorage` when the app namespace is
 * empty: `forBucket('theme-customizer')` then `set('preferences')`.
 * Signed-in `UserSettingsStorage.set` does not write that fallback, so saves
 * and snapshots also mirror a copy here for `installThemeBoot`.
 */
export const themeWebStorageKey = (namespace = ''): string => {
  const bucketNamespace = `${namespace}/${THEME_BUCKET}`;
  return `${bucketNamespace}/${encodeURIComponent(THEME_KEY)}`;
};

const browserStorage = (): Storage | null =>
  typeof localStorage === 'undefined' ? null : localStorage;

/** Boot cache. Independent of whether StorageApi writes through to WebStorage. */
export const writeThemeBootCache = (theme: ThemePreferences): void => {
  const storage = browserStorage();
  if (!storage) return;
  storage.setItem(
    themeWebStorageKey(),
    JSON.stringify(themeSchema.parse(theme)),
  );
};

export const clearThemeBootCache = (): void => {
  browserStorage()?.removeItem(themeWebStorageKey());
};

export interface ThemeStorageSnapshot<T> {
  presence: 'unknown' | 'absent' | 'present';
  value?: T;
}

export interface ThemeStorageSubscription {
  unsubscribe: () => void;
}

/** Structural subset of Backstage `StorageApi` after `forBucket`. */
export interface ThemeStorage {
  snapshot: (key: string) => ThemeStorageSnapshot<unknown>;
  set: (key: string, data: unknown) => Promise<void>;
  remove?: (key: string) => Promise<void>;
  observe$?: (key: string) => {
    subscribe: (
      next: (value: ThemeStorageSnapshot<unknown>) => void,
    ) => ThemeStorageSubscription;
  };
}

export const readStoredTheme = (
  snapshot: ThemeStorageSnapshot<unknown>,
): ThemePreferences | undefined => {
  if (snapshot.presence === 'unknown') return undefined;
  if (snapshot.presence === 'absent') {
    clearThemeBootCache();
    return undefined;
  }
  const parsed = themeSchema.safeParse(snapshot.value);
  if (!parsed.success) return undefined;
  const theme = cloneTheme(parsed.data);
  writeThemeBootCache(theme);
  return theme;
};

export const writeStoredTheme = async (
  storage: ThemeStorage,
  theme: ThemePreferences,
): Promise<ThemePreferences> => {
  const value = cloneTheme(themeSchema.parse(theme));
  await storage.set(THEME_KEY, value);
  writeThemeBootCache(value);
  return value;
};

export const clearStoredTheme = async (
  storage: ThemeStorage,
): Promise<void> => {
  await storage.remove?.(THEME_KEY);
  clearThemeBootCache();
};

/** Synchronous restore from localStorage. No-op when nothing valid is stored. */
export const installThemeBoot = (
  storage: Pick<Storage, 'getItem'> | null = typeof localStorage === 'undefined'
    ? null
    : localStorage,
): void => {
  if (!storage || typeof document === 'undefined') return;
  try {
    const raw = storage.getItem(themeWebStorageKey());
    if (!raw) return;
    const parsed = themeSchema.safeParse(JSON.parse(raw));
    if (parsed.success) applyThemeDocument(cloneTheme(parsed.data));
  } catch {
    // Corrupt preferences fall through to the default theme.
  }
};
