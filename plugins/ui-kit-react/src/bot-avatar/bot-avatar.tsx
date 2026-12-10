import type { CSSProperties } from 'react';
import './bot-avatar.css';
import {
  BOT_AVATAR_BASE,
  BOT_AVATAR_GRID,
  BOT_AVATAR_PALETTES,
  BOT_AVATAR_PRESETS,
  type BotAvatarPatch,
  type BotAvatarPreset,
} from './presets.generated';

export type BotAvatarState = 'idle' | 'thinking' | 'responding';
export type BotAvatarTile = 'auto' | 'light' | 'dark' | 'none';

export { BOT_AVATAR_PRESETS, BOT_AVATAR_GRID };
export type { BotAvatarPreset };

const STATE_SECONDS = { thinking: 1.6, responding: 0.8 } as const;

const TILE_CUT = new Set([
  '0,0',
  '1,0',
  '0,1',
  '15,0',
  '14,0',
  '15,1',
  '0,15',
  '1,15',
  '0,14',
  '15,15',
  '14,15',
  '15,14',
]);

interface PixelRect {
  x: number;
  y: number;
  w: number;
  fill: string;
}

const tileRows = (): string[] => {
  const rows: string[] = [];
  for (let y = 0; y < BOT_AVATAR_GRID; y += 1) {
    let row = '';
    for (let x = 0; x < BOT_AVATAR_GRID; x += 1) {
      row += TILE_CUT.has(`${x},${y}`) ? '.' : 't';
    }
    rows.push(row);
  }
  return rows;
};

const TILE_ROWS = tileRows();

/** FNV-1a, 32-bit. Stable across sessions so a bot keeps one fallback robot. */
export const hashBotId = (botId: string): number => {
  let hash = 0x811c9dc5;
  for (let index = 0; index < botId.length; index += 1) {
    hash ^= botId.charCodeAt(index);
    hash = Math.imul(hash, 0x01000193);
  }
  return hash >>> 0;
};

const presetAt = (index: number): BotAvatarPreset => {
  const preset = BOT_AVATAR_PRESETS[index];
  if (!preset) throw new Error('bot avatar catalog is empty');
  return preset;
};

export const pickPresetForBot = (botId: string): string =>
  presetAt(hashBotId(botId) % BOT_AVATAR_PRESETS.length).id;

export const resolveBotAvatarPreset = (
  botId: string,
  preset?: string,
): BotAvatarPreset => {
  const chosen = preset
    ? BOT_AVATAR_PRESETS.find(item => item.id === preset)
    : undefined;
  if (chosen) return chosen;
  return presetAt(hashBotId(botId) % BOT_AVATAR_PRESETS.length);
};

const colorsFor = (preset: BotAvatarPreset): Record<string, string> => {
  const palette = BOT_AVATAR_PALETTES[preset.palette];
  return {
    k: BOT_AVATAR_BASE.k,
    w: BOT_AVATAR_BASE.w,
    b: palette?.b ?? BOT_AVATAR_BASE.k,
    s: palette?.s ?? BOT_AVATAR_BASE.k,
    e: palette?.e ?? BOT_AVATAR_BASE.k,
    g: palette?.g ?? BOT_AVATAR_BASE.w,
    a: palette?.a ?? BOT_AVATAR_BASE.k,
  };
};

const runRects = (
  rows: readonly string[],
  fillOf: (char: string) => string | undefined,
): PixelRect[] => {
  const rects: PixelRect[] = [];
  rows.forEach((row, y) => {
    let x = 0;
    while (x < row.length) {
      const char = row[x] ?? '.';
      let end = x + 1;
      while (end < row.length && row[end] === char) end += 1;
      const fill = fillOf(char);
      if (fill) rects.push({ x, y, w: end - x, fill });
      x = end;
    }
  });
  return rects;
};

const overlayRects = (
  rows: readonly string[],
  patches: readonly BotAvatarPatch[],
  colors: Record<string, string>,
): PixelRect[] => {
  const rects: PixelRect[] = [];
  for (const patch of patches) {
    const current = rows[patch.y]?.[patch.x];
    if (current === undefined || current === patch.c) continue;
    const fill = patch.c === '.' ? 'var(--bka-erase)' : colors[patch.c];
    if (!fill) continue;
    rects.push({ x: patch.x, y: patch.y, w: 1, fill });
  }
  return rects;
};

const PixelRun = ({ rects }: { rects: readonly PixelRect[] }) => (
  <>
    {rects.map(rect => (
      <rect
        key={`${rect.y}:${rect.x}:${rect.w}:${rect.fill}`}
        x={rect.x}
        y={rect.y}
        width={rect.w}
        height={1}
        fill={rect.fill}
      />
    ))}
  </>
);

const labelFor = (name: string, state: BotAvatarState): string => {
  switch (state) {
    case 'idle':
      return name;
    case 'thinking':
      return `${name}, pensando`;
    case 'responding':
      return `${name}, respondendo`;
    default: {
      const exhaustive: never = state;
      return exhaustive;
    }
  }
};

const framesOf = (
  preset: BotAvatarPreset,
  state: 'thinking' | 'responding',
): BotAvatarPatch[][] => {
  switch (state) {
    case 'thinking':
      return preset.thinking;
    case 'responding':
      return preset.responding;
    default: {
      const exhaustive: never = state;
      return exhaustive;
    }
  }
};

export const BotAvatarArt = ({
  preset,
  botId,
  state = 'idle',
  size = 32,
  tile = 'auto',
  decorative = true,
  label,
}: {
  preset?: string;
  botId?: string;
  state?: BotAvatarState;
  size?: number;
  tile?: BotAvatarTile;
  decorative?: boolean;
  label?: string;
}) => {
  const art = resolveBotAvatarPreset(botId ?? preset ?? 'bot', preset);
  const palette = BOT_AVATAR_PALETTES[art.palette];
  const colors = colorsFor(art);
  const style = {
    '--bka-tile-light': palette?.tileLight ?? '#e2e6ec',
    '--bka-tile-dark': palette?.tileDark ?? '#2a303b',
  } as CSSProperties;
  const base = runRects(art.rows, char =>
    char === '.' ? undefined : colors[char],
  );
  const tileFill = (which: 'light' | 'dark') =>
    which === 'light' ? 'var(--bka-tile-light)' : 'var(--bka-tile-dark)';
  const spoken = label ?? labelFor(art.name, state);

  return (
    <svg
      className="bka"
      viewBox={`0 0 ${BOT_AVATAR_GRID} ${BOT_AVATAR_GRID}`}
      width={size}
      height={size}
      data-preset={art.id}
      data-state={state}
      data-tile={tile}
      shapeRendering="crispEdges"
      style={style}
      aria-hidden={decorative ? true : undefined}
      role={decorative ? undefined : 'img'}
      aria-label={decorative ? undefined : spoken}
    >
      {tile === 'none'
        ? null
        : (['light', 'dark'] as const).map(which => (
            <g key={which} className={`bka-tile bka-tile-${which}`}>
              <PixelRun
                rects={runRects(TILE_ROWS, char =>
                  char === 't' ? tileFill(which) : undefined,
                )}
              />
            </g>
          ))}
      <g className="bka-base">
        <PixelRun rects={base} />
      </g>
      {(['thinking', 'responding'] as const).map(frameState => {
        const frames = framesOf(art, frameState);
        return frames.map((frame, index) => (
          <g
            key={`${frameState}-${index}`}
            className={`bka-f bka-${frameState}`}
            data-i={index}
            data-rm={index === art.reduced[frameState] ? 'true' : 'false'}
            style={
              state === frameState
                ? {
                    animation: `bka-${frames.length}-${index} ${STATE_SECONDS[frameState]}s steps(1, end) infinite`,
                  }
                : undefined
            }
          >
            <PixelRun rects={overlayRects(art.rows, frame, colors)} />
          </g>
        ));
      })}
    </svg>
  );
};
