import { z } from 'zod';
import { normalizeHex } from './colors';

export const PALETTE_KEYS = [
  'accent',
  'background',
  'surface',
  'text',
  'sidebar',
  'sidebarText',
] as const;

export type PaletteKey = (typeof PALETTE_KEYS)[number];

export const THEME_INPUT_MAX = 2048;

const hex = z.string().transform((value, ctx) => {
  const normalized = normalizeHex(value);
  if (!normalized) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      message: 'Expected #rrggbb',
    });
    return z.NEVER;
  }
  return normalized;
});

export const paletteSchema = z.object({
  accent: hex,
  background: hex,
  surface: hex,
  text: hex,
  sidebar: hex,
  sidebarText: hex,
});

export const themeSchema = z.object({
  version: z.literal(1),
  presetId: z
    .string()
    .regex(
      /^[a-z0-9-]{1,64}$/u,
      'presetId must be lowercase letters, digits, or hyphens',
    ),
  fontId: z.enum([
    'system',
    'inter',
    'ibm-plex-sans',
    'atkinson-hyperlegible',
    'jetbrains-mono',
  ]),
  fontScale: z.enum(['sm', 'md', 'lg']),
  radius: z.enum(['none', 'sm', 'md', 'lg']),
  density: z.enum(['compact', 'comfortable']),
  light: paletteSchema,
  dark: paletteSchema,
});

export type ThemePreferences = z.infer<typeof themeSchema>;
export type Palette = ThemePreferences['light'];
export type ColorMode = 'light' | 'dark';
export type FontId = ThemePreferences['fontId'];
export type FontScale = ThemePreferences['fontScale'];
export type RadiusScale = ThemePreferences['radius'];
export type Density = ThemePreferences['density'];

export const cloneTheme = (theme: ThemePreferences): ThemePreferences => ({
  version: theme.version,
  presetId: theme.presetId,
  fontId: theme.fontId,
  fontScale: theme.fontScale,
  radius: theme.radius,
  density: theme.density,
  light: { ...theme.light },
  dark: { ...theme.dark },
});

const paletteFromParts = (parts: string[]): Palette => {
  const colors = parts.map(normalizeHex);
  if (colors.some(color => color === undefined)) {
    throw new Error('Colors must be #rgb or #rrggbb');
  }
  const palette = {} as Palette;
  PALETTE_KEYS.forEach((key, index) => {
    const color = colors[index];
    if (!color) throw new Error('Colors must be #rgb or #rrggbb');
    palette[key] = color;
  });
  return palette;
};

/** Slack-style comma string: 12 hex colors (light then dark), then font, scale, radius, density. */
export const serializeTheme = (theme: ThemePreferences): string => {
  const colors = (palette: Palette) =>
    PALETTE_KEYS.map(key => palette[key]).join(',');
  return [
    colors(theme.light),
    colors(theme.dark),
    theme.fontId,
    theme.fontScale,
    theme.radius,
    theme.density,
  ].join(',');
};

export const serializeThemeJson = (theme: ThemePreferences): string =>
  JSON.stringify(themeSchema.parse(theme));

export class ThemeParseError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'ThemeParseError';
  }
}

const formatZodError = (error: z.ZodError): string =>
  error.issues
    .map(issue => `${issue.path.join('.') || 'theme'}: ${issue.message}`)
    .join('; ');

/**
 * Parse a share string or JSON theme.
 * A 6-color string updates only `mode` on `base` and marks the theme custom.
 * A 16-field string or a JSON object replaces the whole theme.
 */
export const parseThemeInput = (
  input: string,
  base: ThemePreferences,
  mode: ColorMode,
): ThemePreferences => {
  if (input.length > THEME_INPUT_MAX) {
    throw new ThemeParseError(
      `Theme string is longer than ${THEME_INPUT_MAX} characters`,
    );
  }
  const trimmed = input.trim();
  if (!trimmed) {
    throw new ThemeParseError('Theme string is empty');
  }
  try {
    if (trimmed.startsWith('{')) {
      const parsed = themeSchema.safeParse(JSON.parse(trimmed));
      if (!parsed.success) {
        throw new ThemeParseError(formatZodError(parsed.error));
      }
      return cloneTheme(parsed.data);
    }
    const parts = trimmed.split(',').map(part => part.trim());
    if (parts.length === 6) {
      return cloneTheme({
        ...base,
        presetId: 'custom',
        [mode]: paletteFromParts(parts),
      });
    }
    if (parts.length === 16) {
      const parsed = themeSchema.safeParse({
        version: 1,
        presetId: 'custom',
        light: paletteFromParts(parts.slice(0, 6)),
        dark: paletteFromParts(parts.slice(6, 12)),
        fontId: parts[12],
        fontScale: parts[13],
        radius: parts[14],
        density: parts[15],
      });
      if (!parsed.success) {
        throw new ThemeParseError(formatZodError(parsed.error));
      }
      return cloneTheme(parsed.data);
    }
    throw new ThemeParseError(
      'Use 6 colors, 16 comma-separated fields, or a JSON theme',
    );
  } catch (error) {
    if (error instanceof ThemeParseError) throw error;
    if (error instanceof SyntaxError) {
      throw new ThemeParseError('Theme JSON is not valid');
    }
    throw new ThemeParseError(
      error instanceof Error ? error.message : 'Could not parse theme',
    );
  }
};

export const tryParseThemeInput = (
  input: string,
  base: ThemePreferences,
  mode: ColorMode,
): { ok: true; theme: ThemePreferences } | { ok: false; error: string } => {
  try {
    return { ok: true, theme: parseThemeInput(input, base, mode) };
  } catch (error) {
    return {
      ok: false,
      error: error instanceof Error ? error.message : 'Could not parse theme',
    };
  }
};
