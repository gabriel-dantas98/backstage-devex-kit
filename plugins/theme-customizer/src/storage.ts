import {
  applyThemeDocument,
  clearThemeDocument,
} from '@devex-kit/backstage-plugin-ui-kit-react';
import {
  cloneTheme,
  themeSchema,
} from '@devex-kit/backstage-plugin-ui-kit-react';
import type { ThemePreferences } from '@devex-kit/backstage-plugin-ui-kit-react';

export const THEME_BUCKET = 'theme-customizer';
export const THEME_KEY = 'preferences';

/**
 * Fallback ref before this tab has resolved an identity.
 * The guest provider signs in as `user:development/guest`. App shells
 * without a sign-in page use `user:default/guest`. Both are guests.
 */
export const GUEST_THEME_USER = 'user:default/guest';

/** Any `user:<namespace>/guest` shares the empty WebStorage boot key. */
export const isGuestThemeUser = (userRef: string): boolean =>
  /^user:[^/]+\/guest$/u.test(userRef);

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
 * Every guest identity uses the empty WebStorage namespace:
 * `/theme-customizer/preferences`. A signed-in user matches
 * `UserSettingsStorage`: `user:default/alice/theme-customizer/preferences`.
 */
export const themeWebStorageKey = (
  userRef: string = themeBootUser(),
): string => {
  const namespace = !userRef || isGuestThemeUser(userRef) ? '' : userRef;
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
  if (themeWebStorageKey(previous) !== themeWebStorageKey(next)) {
    clearThemeDocument();
    installThemeBoot();
  }
};

export interface ThemeIdentitySource {
  getBackstageIdentity: () => Promise<{ userEntityRef: string }>;
}

const themeIdentityRef = async (
  identity: ThemeIdentitySource,
): Promise<string> => {
  try {
    const result = await identity.getBackstageIdentity();
    return result.userEntityRef || GUEST_THEME_USER;
  } catch {
    return GUEST_THEME_USER;
  }
};

/**
 * IdentityApi has no change stream. Resolve now, and again when the tab is
 * focused or becomes visible, so sign-in on this page switches the boot user
 * without a remount. A change while the tab stays focused and visible is
 * picked up on the next focus.
 */
export const watchThemeBootUser = (
  identity: ThemeIdentitySource,
  onUser: (userRef: string) => void,
): (() => void) => {
  let active = true;
  let generation = 0;
  const resolve = () => {
    const ticket = generation + 1;
    generation = ticket;
    void themeIdentityRef(identity).then(userRef => {
      if (!active || ticket !== generation) return;
      setThemeBootUser(userRef);
      onUser(userRef);
    });
  };
  const onVisible = () => {
    if (document.visibilityState === 'visible') resolve();
  };
  resolve();
  window.addEventListener('focus', resolve);
  document.addEventListener('visibilitychange', onVisible);
  return () => {
    active = false;
    window.removeEventListener('focus', resolve);
    document.removeEventListener('visibilitychange', onVisible);
  };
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
    clearThemeDocument();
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
