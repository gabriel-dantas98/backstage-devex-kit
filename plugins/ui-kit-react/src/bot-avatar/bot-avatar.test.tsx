import { render } from '@testing-library/react';
import {
  BOT_AVATAR_GRID,
  BOT_AVATAR_PRESETS,
  BotAvatarArt,
  hashBotId,
  pickPresetForBot,
  resolveBotAvatarPreset,
} from './bot-avatar';

const CHARS = new Set(['.', 'k', 'b', 's', 'e', 'g', 'a', 'w']);
const BANNED = ['grafana', 'datadog', 'kubernetes', 'kube', 'tekton', 'argo'];

const changedPixels = (
  rows: readonly string[],
  patches: readonly { x: number; y: number; c: string }[],
) => patches.filter(patch => rows[patch.y]?.[patch.x] !== patch.c).length;

describe('bot avatar catalog', () => {
  it('keeps every matrix symmetric, 16x16, and free of brand tokens', () => {
    expect(BOT_AVATAR_PRESETS.length).toBeGreaterThanOrEqual(16);
    const ids = new Set<string>();
    for (const preset of BOT_AVATAR_PRESETS) {
      expect(ids.has(preset.id)).toBe(false);
      ids.add(preset.id);
      const blob = `${preset.id} ${preset.name} ${preset.role} ${preset.vibe}`;
      for (const token of BANNED) {
        expect(blob.toLowerCase().includes(token)).toBe(false);
      }
      expect(preset.rows).toHaveLength(BOT_AVATAR_GRID);
      for (const row of preset.rows) {
        expect(row).toHaveLength(BOT_AVATAR_GRID);
        expect([...row].every(char => CHARS.has(char))).toBe(true);
        expect(row).toBe([...row].reverse().join(''));
      }
      for (const state of ['thinking', 'responding'] as const) {
        const frames = preset[state];
        expect(frames.length).toBeGreaterThanOrEqual(2);
        expect(frames.length).toBeLessThanOrEqual(6);
        const reduced = frames[preset.reduced[state]];
        expect(reduced).toBeDefined();
        expect(changedPixels(preset.rows, reduced ?? [])).toBeGreaterThan(0);
      }
    }
  });

  it('hashes a bot id to a stable preset', () => {
    expect(hashBotId('deploy-bot')).toBe(3096105706);
    expect(pickPresetForBot('deploy-bot')).toBe('visor');
    expect(pickPresetForBot('deploy-bot')).toBe(pickPresetForBot('deploy-bot'));
    expect(pickPresetForBot('cost-bot')).toBe('caixote');
    expect(resolveBotAvatarPreset('deploy-bot', 'nope').id).toBe('visor');
    expect(resolveBotAvatarPreset('deploy-bot', 'antena').id).toBe('antena');
  });
});

describe('BotAvatarArt', () => {
  it('draws the light and dark tiles and the idle sprite', () => {
    const { container } = render(<BotAvatarArt preset="antena" />);
    const svg = container.querySelector('svg');
    expect(svg).toHaveAttribute('data-preset', 'antena');
    expect(svg).toHaveAttribute('data-state', 'idle');
    expect(svg).toHaveAttribute('data-tile', 'auto');
    expect(svg).toHaveAttribute('aria-hidden', 'true');
    expect(svg?.querySelector('.bka-tile-light rect')).toHaveAttribute(
      'fill',
      'var(--bka-tile-light)',
    );
    expect(svg?.querySelector('.bka-tile-dark rect')).toHaveAttribute(
      'fill',
      'var(--bka-tile-dark)',
    );
    expect(svg).toHaveStyle({ '--bka-tile-light': '#cdeef7' });
    expect(svg?.querySelectorAll('.bka-thinking')).toHaveLength(4);
    expect(
      svg?.querySelector('.bka-thinking[data-i="0"]')?.getAttribute('style'),
    ).toBeNull();
  });

  it('steps the thinking frames and names a non-decorative avatar', () => {
    const { container } = render(
      <BotAvatarArt preset="antena" state="thinking" decorative={false} />,
    );
    const svg = container.querySelector('svg');
    expect(svg).toHaveAttribute('role', 'img');
    expect(svg).toHaveAttribute('aria-label', 'Antena, pensando');
    const first = svg?.querySelector('.bka-thinking[data-i="0"]');
    expect(first).toHaveAttribute('data-rm', 'false');
    const motion = first?.getAttribute('style') ?? '';
    expect(motion).toContain('bka-4-0');
    expect(motion).toContain('1.6s');
    expect(motion).toContain('steps(1');
    expect(svg?.querySelector('.bka-thinking[data-i="1"]')).toHaveAttribute(
      'data-rm',
      'true',
    );
    expect(
      svg?.querySelector('.bka-responding')?.getAttribute('style'),
    ).toBeNull();
  });
});
