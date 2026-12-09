import { hexToRgb, normalizeHex } from './colors';
import type { Palette } from './types';

const linearize = (channel: number): number => {
  const s = channel / 255;
  return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
};

/** WCAG 2 relative luminance for an opaque hex color. */
export const relativeLuminance = (hex: string): number => {
  const { r, g, b } = hexToRgb(hex);
  return 0.2126 * linearize(r) + 0.7152 * linearize(g) + 0.0722 * linearize(b);
};

/**
 * WCAG 2 contrast ratio in the range 1..21. Order of the colors does not matter.
 * Throws if either color is not a hex.
 */
export const contrastRatio = (
  foreground: string,
  background: string,
): number => {
  const lighter = Math.max(
    relativeLuminance(foreground),
    relativeLuminance(background),
  );
  const darker = Math.min(
    relativeLuminance(foreground),
    relativeLuminance(background),
  );
  return (lighter + 0.05) / (darker + 0.05);
};

/** Black or white, whichever contrasts more with `background`. */
export const bestForeground = (background: string): '#000000' | '#ffffff' =>
  contrastRatio('#000000', background) >= contrastRatio('#ffffff', background)
    ? '#000000'
    : '#ffffff';

export const CONTRAST_AA = 4.5;
export const CONTRAST_SAVE_MIN = 3;

export type ContrastLevel = 'pass' | 'warn' | 'fail';

export const contrastLevel = (ratio: number): ContrastLevel => {
  if (ratio < CONTRAST_SAVE_MIN) return 'fail';
  if (ratio < CONTRAST_AA) return 'warn';
  return 'pass';
};

export interface ContrastPair {
  id: 'text-background' | 'text-surface' | 'accent-background' | 'sidebar';
  label: string;
  foreground: string;
  background: string;
  ratio: number;
  level: ContrastLevel;
}

export const contrastPairs = (palette: Palette): ContrastPair[] => {
  const specs: Array<Omit<ContrastPair, 'ratio' | 'level'>> = [
    {
      id: 'text-background',
      label: 'Text on background',
      foreground: palette.text,
      background: palette.background,
    },
    {
      id: 'text-surface',
      label: 'Text on surface',
      foreground: palette.text,
      background: palette.surface,
    },
    {
      id: 'accent-background',
      label: 'Accent on background',
      foreground: palette.accent,
      background: palette.background,
    },
    {
      id: 'sidebar',
      label: 'Sidebar text',
      foreground: palette.sidebarText,
      background: palette.sidebar,
    },
  ];
  return specs.map(spec => {
    const ratio = contrastRatio(spec.foreground, spec.background);
    return { ...spec, ratio, level: contrastLevel(ratio) };
  });
};

export const worstContrast = (palette: Palette): number =>
  Math.min(...contrastPairs(palette).map(pair => pair.ratio));

export const isHexColor = (value: string): boolean =>
  normalizeHex(value) !== undefined;
