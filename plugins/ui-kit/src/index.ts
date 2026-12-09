import './theme/fonts';

export { uiKitPlugin as default } from './plugin';
export { CicdTable } from './blocks/cicd-table/cicd-table';
export type {
  CicdTableProps,
  PipelineRun,
  PipelineStatus,
} from './blocks/cicd-table/cicd-table';
export { PipelinesSummary } from './blocks/pipelines-widget/pipelines-widget';

export { ColorSwatchPicker } from './theme/components/color-swatch-picker';
export type { ColorSwatchPickerProps } from './theme/components/color-swatch-picker';
export { THEME_SWATCHES } from './theme/components/color-swatch-picker';
export { FontPicker } from './theme/components/font-picker';
export type { FontPickerProps } from './theme/components/font-picker';
export { ThemePreviewCard } from './theme/components/theme-preview-card';
export type { ThemePreviewCardProps } from './theme/components/theme-preview-card';
export { ContrastBadge } from './theme/components/contrast-badge';
export type { ContrastBadgeProps } from './theme/components/contrast-badge';
export { ThemeShowcase } from './theme/components/theme-showcase';

export {
  CONTRAST_AA,
  CONTRAST_SAVE_MIN,
  contrastLevel,
  contrastPairs,
  contrastRatio,
  relativeLuminance,
  worstContrast,
} from './theme/contrast';
export type { ContrastLevel, ContrastPair } from './theme/contrast';
export {
  ThemeParseError,
  cloneTheme,
  parseThemeInput,
  serializeTheme,
  serializeThemeJson,
  themeSchema,
  tryParseThemeInput,
} from './theme/codec';
export {
  applyThemeDocument,
  clearThemeDocument,
  holdThemePreview,
  isThemePreviewHeld,
  themeToCss,
} from './theme/apply-theme';
export { useThemePreview } from './theme/use-theme-preview';
export {
  THEME_BUCKET,
  THEME_KEY,
  installThemeBoot,
  readStoredTheme,
  themeWebStorageKey,
  writeStoredTheme,
} from './theme/storage';
export type { ThemeStorage, ThemeStorageSnapshot } from './theme/storage';
export { DEFAULT_THEME, PRESETS, presetById } from './theme/presets';
export type { ThemePreset } from './theme/presets';
export { UI_FONTS, fontById, MONO_STACK } from './theme/fonts';
export { COLOR_MODES } from './theme/types';
export type {
  ColorMode,
  Density,
  FontId,
  FontScale,
  Palette,
  PaletteKey,
  RadiusScale,
  ThemePreferences,
} from './theme/types';
