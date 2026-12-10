import { useEffect } from 'react';
import { bestForeground } from '../contrast';
import { ensureFont, fontById, MONO_STACK } from '../fonts';
import type { Palette, RadiusScale, ThemePreferences } from '../types';
import '../theme-controls.css';

const PREVIEW_RADIUS: Record<RadiusScale, string> = {
  none: '0px',
  sm: '0.25rem',
  md: '0.5rem',
  lg: '0.75rem',
};

export interface ThemePreviewCardProps {
  palette: Palette;
  fontId: ThemePreferences['fontId'];
  radius: RadiusScale;
  title?: string;
}

export const ThemePreviewCard = ({
  palette,
  fontId,
  radius,
  title = 'Preview',
}: ThemePreviewCardProps) => {
  const font = fontById(fontId).stack;
  const corner = PREVIEW_RADIUS[radius];
  useEffect(() => {
    ensureFont('jetbrains-mono');
  }, []);
  return (
    <div
      className="devex-preview"
      data-testid="theme-preview"
      style={{
        background: palette.background,
        color: palette.text,
        fontFamily: font,
        borderRadius: corner,
      }}
    >
      <div
        className="devex-preview-side"
        style={{ background: palette.sidebar, color: palette.sidebarText }}
      >
        <span
          className="devex-preview-dot"
          style={{ background: palette.accent }}
        />
        <span>devex-kit</span>
        <span>#design</span>
        <span>#alerts</span>
      </div>
      <div className="devex-preview-main">
        <strong>{title}</strong>
        <span>The quick brown fox jumps over the lazy dog.</span>
        <div
          className="devex-preview-surface"
          style={{
            background: palette.surface,
            color: palette.text,
            borderRadius: corner,
          }}
        >
          Surface card
        </div>
        <button
          type="button"
          className="devex-preview-accent"
          tabIndex={-1}
          style={{
            background: palette.accent,
            color: bestForeground(palette.accent),
            borderRadius: corner,
          }}
        >
          Accent
        </button>
        <code style={{ fontFamily: MONO_STACK }}>const theme = true;</code>
      </div>
    </div>
  );
};
