/** Normalize #RGB / #RRGGBB to lowercase #rrggbb. Returns undefined when invalid. */
export const normalizeHex = (input: string): string | undefined => {
  const raw = input.trim().replace(/^#/, '');
  if (/^[0-9a-fA-F]{3}$/.test(raw)) {
    const [r, g, b] = raw;
    return `#${r}${r}${g}${g}${b}${b}`.toLowerCase();
  }
  if (/^[0-9a-fA-F]{6}$/.test(raw)) {
    return `#${raw.toLowerCase()}`;
  }
  return undefined;
};

export interface Rgb {
  r: number;
  g: number;
  b: number;
}

export const hexToRgb = (hex: string): Rgb => {
  const normalized = normalizeHex(hex);
  if (!normalized) {
    throw new Error(`Invalid hex color: ${hex}`);
  }
  return {
    r: Number.parseInt(normalized.slice(1, 3), 16),
    g: Number.parseInt(normalized.slice(3, 5), 16),
    b: Number.parseInt(normalized.slice(5, 7), 16),
  };
};

const channelToHex = (value: number): string =>
  Math.max(0, Math.min(255, Math.round(value)))
    .toString(16)
    .padStart(2, '0');

/** Mix `amount` of `target` into `base`. 0 returns base, 1 returns target. */
export const mixHex = (
  base: string,
  target: string,
  amount: number,
): string => {
  const from = hexToRgb(base);
  const to = hexToRgb(target);
  const weight = Math.max(0, Math.min(1, amount));
  const mix = (a: number, b: number) => a + (b - a) * weight;
  return `#${channelToHex(mix(from.r, to.r))}${channelToHex(
    mix(from.g, to.g),
  )}${channelToHex(mix(from.b, to.b))}`;
};
