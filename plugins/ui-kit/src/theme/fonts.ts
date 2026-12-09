import '@fontsource/atkinson-hyperlegible/latin-400.css';
import '@fontsource/atkinson-hyperlegible/latin-700.css';
import '@fontsource/ibm-plex-sans/latin-400.css';
import '@fontsource/ibm-plex-sans/latin-600.css';
import '@fontsource/inter/latin-400.css';
import '@fontsource/inter/latin-600.css';
import '@fontsource/jetbrains-mono/latin-400.css';
import '@fontsource/jetbrains-mono/latin-500.css';
import type { FontId } from './types';

export const MONO_STACK =
  "'JetBrains Mono', ui-monospace, 'Menlo', 'Monaco', 'Consolas', monospace";

export interface UiFont {
  id: FontId;
  label: string;
  stack: string;
}

export const UI_FONTS: readonly UiFont[] = [
  {
    id: 'system',
    label: 'System',
    stack: "system-ui, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif",
  },
  {
    id: 'inter',
    label: 'Inter',
    stack: "'Inter', system-ui, sans-serif",
  },
  {
    id: 'ibm-plex-sans',
    label: 'IBM Plex Sans',
    stack: "'IBM Plex Sans', system-ui, sans-serif",
  },
  {
    id: 'atkinson-hyperlegible',
    label: 'Atkinson Hyperlegible',
    stack: "'Atkinson Hyperlegible', system-ui, sans-serif",
  },
  {
    id: 'jetbrains-mono',
    label: 'JetBrains Mono',
    stack: "'JetBrains Mono', ui-monospace, monospace",
  },
];

export const fontById = (id: FontId): UiFont => {
  const font = UI_FONTS.find(item => item.id === id);
  if (!font) {
    throw new Error(`Unknown font: ${id}`);
  }
  return font;
};
