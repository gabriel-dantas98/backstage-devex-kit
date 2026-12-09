import { themeSchema } from './codec';
import { applyThemeDocument } from './apply-theme';
import { cloneTheme } from './codec';
import type { ThemePreferences } from './types';

export const THEME_BUCKET = 'theme-customizer';
export const THEME_KEY = 'preferences';

/**
 * localStorage key used by Backstage `WebStorage` when the app namespace is
 * empty (the default): `forBucket('theme-customizer')` then `set('preferences')`.
 * User Settings Storage writes through to that same fallback, so a boot read
 * sees the last saved theme before React paints.
 */
export const themeWebStorageKey = (namespace = ''): string => {
  const bucketNamespace = `${namespace}/${THEME_BUCKET}`;
  return `${bucketNamespace}/${encodeURIComponent(THEME_KEY)}`;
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
  observe$?: (key: string) => {
    subscribe: (
      next: (value: ThemeStorageSnapshot<unknown>) => void,
    ) => ThemeStorageSubscription;
  };
}

export const readStoredTheme = (
  snapshot: ThemeStorageSnapshot<unknown>,
): ThemePreferences | undefined => {
  if (snapshot.presence !== 'present') return undefined;
  const parsed = themeSchema.safeParse(snapshot.value);
  return parsed.success ? cloneTheme(parsed.data) : undefined;
};

export const writeStoredTheme = async (
  storage: ThemeStorage,
  theme: ThemePreferences,
): Promise<ThemePreferences> => {
  const value = cloneTheme(themeSchema.parse(theme));
  await storage.set(THEME_KEY, value);
  return value;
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
