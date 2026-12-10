import { applyThemeDocument, clearThemeDocument } from './apply-theme';
import { cloneTheme, themeSchema } from './codec';
import type { ThemePreferences } from './types';

export const THEME_BUCKET = 'theme-customizer';
export const THEME_KEY = 'preferences';

/** Backstage guest identity. Shares the empty WebStorage namespace. */
export const GUEST_THEME_USER = 'user:default/guest';

const BOOT_USER_SESSION_KEY = 'devex-kit-theme-user';

const sessionStore = (): Storage | null =>
  typeof sessionStorage === 'undefined' ? null : sessionStorage;

/** User the next cold paint belongs to. Guest when this tab has not signed in. */
export const themeBootUser = (): string => {
  try {
    return sessionStore()?.getItem(BOOT_USER_SESSION_KEY) || GUEST_THEME_USER;
  } catch {
    return GUEST_THEME_USER;
  }
};

/**
 * localStorage key for one user's boot cache.
 * Guest matches empty-namespace WebStorage: `/theme-customizer/preferences`.
 * A signed-in user matches `UserSettingsStorage`'s namespace:
 * `user:default/alice/theme-customizer/preferences`.
 */
export const themeWebStorageKey = (
  userRef: string = themeBootUser(),
): string => {
  const namespace = !userRef || userRef === GUEST_THEME_USER ? '' : userRef;
  return `${namespace}/${THEME_BUCKET}/${encodeURIComponent(THEME_KEY)}`;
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

/** Remember who this tab is painting for, and drop the previous user's style. */
export const setThemeBootUser = (userRef: string): void => {
  const next = userRef || GUEST_THEME_USER;
  const previous = themeBootUser();
  try {
    sessionStore()?.setItem(BOOT_USER_SESSION_KEY, next);
  } catch {
    // sessionStorage can throw when it is disabled.
  }
  if (previous !== next) {
    clearThemeDocument();
    installThemeBoot();
  }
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
  if (!parsed.success) {
    clearThemeBootCache();
    clearThemeDocument();
    return undefined;
  }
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
