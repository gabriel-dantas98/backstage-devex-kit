import { PALETTE_KEYS } from './codec';
import { bestForeground, contrastRatio, deriveSecondary } from './contrast';
import { mixHex } from './colors';
import { ensureFont, fontById, MONO_STACK } from './fonts';
import type {
  Density,
  FontScale,
  Palette,
  RadiusScale,
  ThemePreferences,
} from './types';

export const THEME_STYLE_ID = 'devex-kit-theme';

let previewHolders = 0;

/** While a customizer is mounted, the saved-theme applicator must not clobber the draft. */
export const holdThemePreview = (): (() => void) => {
  previewHolders += 1;
  return () => {
    previewHolders = Math.max(0, previewHolders - 1);
  };
};

export const isThemePreviewHeld = (): boolean => previewHolders > 0;

const FONT_SCALE: Record<FontScale, number> = {
  sm: 0.875,
  md: 1,
  lg: 1.125,
};

const BASE_FONT_SIZES = [
  0.625, 0.75, 0.875, 1, 1.25, 1.5, 2, 3, 4, 5.75,
] as const;

const RADIUS: Record<RadiusScale, readonly string[]> = {
  none: ['0px', '0px', '0px', '0px', '0px', '0px'],
  sm: ['0.125rem', '0.1875rem', '0.25rem', '0.375rem', '0.5rem', '0.75rem'],
  md: ['0.125rem', '0.25rem', '0.5rem', '0.75rem', '1rem', '1.25rem'],
  lg: ['0.375rem', '0.5rem', '0.75rem', '1rem', '1.5rem', '2rem'],
};

const DENSITY: Record<Density, string> = {
  compact: '0.2rem',
  comfortable: '0.25rem',
};

const hoverAccent = (accent: string): string => {
  const towardBlack = mixHex(accent, '#000000', 0.16);
  if (contrastRatio(towardBlack, accent) < 1.15) {
    return mixHex(accent, '#ffffff', 0.18);
  }
  return towardBlack;
};

const paletteDeclarations = (palette: Palette): string => {
  const accentFg = bestForeground(palette.accent);
  const accentHover = hoverAccent(palette.accent);
  const accentDisabled = mixHex(palette.accent, palette.background, 0.45);
  const secondary = deriveSecondary(palette);
  const border = mixHex(palette.background, palette.text, 0.18);
  const raised = mixHex(palette.surface, palette.background, 0.4);
  const lines = [
    // DevEx tokens are the source of truth.
    `--devex-accent: ${palette.accent};`,
    `--devex-accent-hover: ${accentHover};`,
    `--devex-accent-fg: ${accentFg};`,
    `--devex-canvas: ${palette.background};`,
    `--devex-surface: ${palette.surface};`,
    `--devex-surface-raised: ${raised};`,
    `--devex-text: ${palette.text};`,
    `--devex-text-muted: ${secondary};`,
    `--devex-border: ${border};`,
    `--devex-focus: ${palette.accent};`,
    `--devex-sidebar-bg: ${palette.sidebar};`,
    `--devex-sidebar-fg: ${palette.sidebarText};`,
    // Bridge for Backstage pages and plugins that render @backstage/ui.
    `--bui-accent-bg: var(--devex-accent);`,
    `--bui-accent-bg-hover: var(--devex-accent-hover);`,
    `--bui-accent-bg-disabled: ${accentDisabled};`,
    `--bui-accent-fg: var(--devex-accent-fg);`,
    `--bui-accent-fg-disabled: ${mixHex(accentFg, palette.accent, 0.45)};`,
    // @backstage/ui@0.20 primary Button still paints from the solid tokens.
    `--bui-bg-solid: var(--devex-accent);`,
    `--bui-bg-solid-hover: var(--devex-accent-hover);`,
    `--bui-bg-solid-pressed: var(--devex-accent-hover);`,
    `--bui-bg-solid-disabled: ${accentDisabled};`,
    `--bui-fg-solid: var(--devex-accent-fg);`,
    `--bui-fg-solid-disabled: ${mixHex(accentFg, palette.accent, 0.45)};`,
    `--bui-bg-app: var(--devex-canvas);`,
    `--bui-bg-neutral-1: var(--devex-surface);`,
    `--bui-bg-neutral-2: var(--devex-surface-raised);`,
    `--bui-bg-neutral-3: var(--devex-surface);`,
    `--bui-bg-neutral-4: var(--devex-surface-raised);`,
    `--bui-fg-primary: var(--devex-text);`,
    `--bui-fg-secondary: var(--devex-text-muted);`,
    `--bui-border-1: var(--devex-border);`,
    `--bui-ring: var(--devex-focus);`,
  ];
  return lines.join('\n  ');
};

const sharedDeclarations = (theme: ThemePreferences): string => {
  const scale = FONT_SCALE[theme.fontScale];
  const sizes = BASE_FONT_SIZES.map(
    (size, index) =>
      `--bui-font-size-${index + 1}: calc(${size}rem * ${scale});`,
  );
  const radii = RADIUS[theme.radius].map(
    (value, index) => `--bui-radius-${index + 1}: ${value};`,
  );
  return [
    `--bui-font-regular: ${fontById(theme.fontId).stack};`,
    `--bui-font-monospace: ${MONO_STACK};`,
    `--bui-space: ${DENSITY[theme.density]};`,
    `--devex-font: var(--bui-font-regular);`,
    `--devex-font-mono: var(--bui-font-monospace);`,
    `--devex-body-size: var(--bui-font-size-3);`,
    `--devex-control-radius: var(--bui-radius-3);`,
    `--devex-panel-radius: var(--bui-radius-4);`,
    `--devex-page-gap: calc(7 * var(--bui-space));`,
    ...sizes,
    ...radii,
  ].join('\n  ');
};

/**
 * Token overrides join BUI's empty `theme` layer, which is ordered after
 * `tokens` and `base`. Shell colors that MUI paints with unlayered JSS still
 * need `!important` inside that layer; everything else does not.
 * Colors are not set on bare `:root`. `html` gets `data-theme-mode` so it
 * follows the same mode Backstage puts on `body`.
 */
const HEX6 = /^#[0-9a-f]{6}$/u;

const assertPalette = (palette: Palette, mode: string): void => {
  for (const key of PALETTE_KEYS) {
    const value = palette[key];
    if (typeof value !== 'string' || !HEX6.test(value)) {
      throw new Error(`Invalid ${mode} palette color ${key}`);
    }
  }
};

export const themeToCss = (theme: ThemePreferences): string => {
  assertPalette(theme.light, 'light');
  assertPalette(theme.dark, 'dark');
  const shared = sharedDeclarations(theme);
  return `@layer theme {
  :root {
    ${shared}
  }
  [data-theme-mode='light'] {
    ${paletteDeclarations(theme.light)}
    ${shared}
  }
  [data-theme-mode='dark'] {
    ${paletteDeclarations(theme.dark)}
    ${shared}
  }
  html,
  body,
  [class*='BackstageSidebarPage-root'] {
    background: var(--bui-bg-app);
    color: var(--bui-fg-primary);
    font-family: var(--bui-font-regular);
  }
  code,
  kbd,
  pre,
  samp {
    font-family: var(--bui-font-monospace);
  }
  [class*='BackstageSidebar-drawer'] {
    background: var(--devex-sidebar-bg) !important;
    color: var(--devex-sidebar-fg) !important;
  }
  [class*='BackstageSidebar-drawer'] [class*='BackstageSidebarItem'] {
    color: var(--devex-sidebar-fg) !important;
  }
  [class*='BackstageSidebarItem-selected'] {
    border-left-color: var(--bui-accent-bg) !important;
  }
  [class*='BackstageHeader-header'] {
    background-color: var(--bui-accent-bg) !important;
    background-image: none !important;
    color: var(--bui-accent-fg) !important;
  }
  [class*='BackstageHeader-header'] :is(h1, h2, h3, p, a, span) {
    color: inherit !important;
  }
}
@media (prefers-reduced-motion: reduce) {
  [class*='BackstageSidebar-drawer'],
  .devex-swatch,
  .devex-preview {
    transition: none;
  }
}
`;
};

const activeThemeMode = (): 'light' | 'dark' => {
  const explicit = document.body?.getAttribute('data-theme-mode');
  if (explicit === 'dark' || explicit === 'light') return explicit;
  if (window.matchMedia?.('(prefers-color-scheme: dark)').matches)
    return 'dark';
  return 'light';
};

let modeObserver: MutationObserver | undefined;
let colorSchemeMedia: MediaQueryList | undefined;
let onColorSchemeChange: (() => void) | undefined;

/** Drop the body observer and the color-scheme listener. */
export const stopDocumentThemeModeSync = (): void => {
  modeObserver?.disconnect();
  modeObserver = undefined;
  if (colorSchemeMedia && onColorSchemeChange) {
    colorSchemeMedia.removeEventListener('change', onColorSchemeChange);
  }
  colorSchemeMedia = undefined;
  onColorSchemeChange = undefined;
};

/** Copy the active mode onto `html` so the document element is not stuck on light. */
export const syncDocumentThemeMode = (): void => {
  if (typeof document === 'undefined') return;
  const mode = activeThemeMode();
  if (document.documentElement.getAttribute('data-theme-mode') !== mode) {
    document.documentElement.setAttribute('data-theme-mode', mode);
  }
  if (modeObserver || !document.body) return;
  modeObserver = new MutationObserver(() => syncDocumentThemeMode());
  modeObserver.observe(document.body, {
    attributes: true,
    attributeFilter: ['data-theme-mode'],
  });
  onColorSchemeChange = () => {
    syncDocumentThemeMode();
  };
  colorSchemeMedia = window.matchMedia?.('(prefers-color-scheme: dark)');
  colorSchemeMedia?.addEventListener('change', onColorSchemeChange);
};

const themeStyleElement = (): HTMLStyleElement | null => {
  if (typeof document === 'undefined') return null;
  const existing = document.getElementById(THEME_STYLE_ID);
  if (existing instanceof HTMLStyleElement) return existing;
  return null;
};

export const readThemeStyleText = (): string =>
  themeStyleElement()?.textContent ?? '';

export const writeThemeStyleText = (css: string): void => {
  if (typeof document === 'undefined') return;
  if (!css) {
    themeStyleElement()?.remove();
    return;
  }
  let style = themeStyleElement();
  if (!style) {
    style = document.createElement('style');
    style.id = THEME_STYLE_ID;
    document.head.appendChild(style);
  }
  style.textContent = css;
};

/** Apply a theme to the document immediately. Safe to call on every edit. */
export const applyThemeDocument = (theme: ThemePreferences): void => {
  ensureFont(theme.fontId);
  writeThemeStyleText(themeToCss(theme));
  syncDocumentThemeMode();
};

export const clearThemeDocument = (): void => {
  writeThemeStyleText('');
  stopDocumentThemeModeSync();
};
