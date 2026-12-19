import { bestForeground } from '../contrast';
import { fontById } from '../fonts';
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
        <strong>DevEx Kit</strong>
        <span className="devex-preview-active">Home</span>
        <span>Catalog</span>
        <span>Pipelines</span>
      </div>
      <div className="devex-preview-main">
        <div className="devex-preview-heading">
          <strong>{title}</strong>
          <span
            className="devex-preview-accent"
            style={{
              background: palette.accent,
              color: bestForeground(palette.accent),
              borderRadius: corner,
            }}
          >
            + Create
          </span>
        </div>
        <div
          className="devex-preview-surface"
          style={{
            background: palette.surface,
            color: palette.text,
            borderRadius: corner,
          }}
        >
          <strong>Software catalog</strong>
          {['payments-api', 'edge-gateway', 'catalog-index'].map(name => (
            <span className="devex-preview-service" key={name}>
              <span aria-hidden="true" style={{ color: palette.accent }}>
                ◇
              </span>
              {name}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
};
