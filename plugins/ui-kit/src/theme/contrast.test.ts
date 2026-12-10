import { bestForeground } from './contrast';
import {
  CONTRAST_AA,
  contrastLevel,
  contrastPairs,
  contrastRatio,
  deriveSecondary,
  relativeLuminance,
  worstContrast,
} from './contrast';
import { PRESETS } from './presets';
import { COLOR_MODES } from './types';

describe('contrast', () => {
  it('matches the WCAG black/white ratio', () => {
    expect(contrastRatio('#000000', '#ffffff')).toBe(21);
    expect(contrastRatio('#ffffff', '#000000')).toBe(21);
    expect(contrastRatio('#fff', '#000')).toBe(21);
    expect(relativeLuminance('#ffffff')).toBeCloseTo(1, 5);
    expect(relativeLuminance('#000000')).toBe(0);
  });

  it('is symmetric and flags the AA boundary', () => {
    const ratio = contrastRatio('#767676', '#ffffff');
    expect(ratio).toBeGreaterThan(4.5);
    expect(ratio).toBeLessThan(4.6);
    expect(contrastRatio('#ffffff', '#767676')).toBeCloseTo(ratio, 10);
    expect(contrastLevel(ratio)).toBe('pass');
    expect(contrastLevel(4.49)).toBe('warn');
    expect(contrastLevel(2.9)).toBe('fail');
    expect(contrastLevel(CONTRAST_AA)).toBe('pass');
  });

  it('picks the stronger foreground', () => {
    expect(bestForeground('#ffffff')).toBe('#000000');
    expect(bestForeground('#000000')).toBe('#ffffff');
    expect(bestForeground('#9cc9ff')).toBe('#000000');
  });

  it('derives the most muted secondary that still clears AA', () => {
    const open = deriveSecondary({
      accent: '#000000',
      background: '#ffffff',
      surface: '#ffffff',
      text: '#000000',
      sidebar: '#000000',
      sidebarText: '#ffffff',
    });
    expect(open).not.toBe('#000000');
    expect(contrastRatio(open, '#ffffff')).toBeGreaterThanOrEqual(CONTRAST_AA);
  });

  it('reports the pairs and the worst ratio', () => {
    const palette = {
      accent: '#ffffff',
      background: '#ffffff',
      surface: '#000000',
      text: '#000000',
      sidebar: '#000000',
      sidebarText: '#ffffff',
    };
    const pairs = contrastPairs(palette);
    expect(pairs.map(pair => pair.id)).toEqual([
      'text-background',
      'text-surface',
      'accent-background',
      'accent-surface',
      'secondary-surface',
      'sidebar',
    ]);
    expect(pairs[0].ratio).toBe(21);
    expect(pairs[2].level).toBe('fail');
    expect(worstContrast(palette)).toBe(1);
  });

  it('keeps every preset at or above AA in both modes', () => {
    for (const preset of PRESETS) {
      for (const mode of COLOR_MODES) {
        const worst = worstContrast(preset.theme[mode]);
        expect({ id: preset.id, mode, worst }).toEqual({
          id: preset.id,
          mode,
          worst: expect.any(Number),
        });
        expect(worst).toBeGreaterThanOrEqual(CONTRAST_AA);
      }
    }
  });
});
