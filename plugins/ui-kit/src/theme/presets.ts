import { cloneTheme } from './codec';
import type { Palette, ThemePreferences } from './types';

const theme = (
  id: string,
  light: Palette,
  dark: Palette,
  extras: Pick<ThemePreferences, 'fontId' | 'fontScale' | 'radius' | 'density'>,
): ThemePreferences => ({
  version: 1,
  presetId: id,
  ...extras,
  light,
  dark,
});

export interface ThemePreset {
  id: string;
  name: string;
  description: string;
  theme: ThemePreferences;
}

export const PRESETS: readonly ThemePreset[] = [
  {
    id: 'backstage',
    name: 'Backstage',
    description: 'The default Backstage blue, with a dark sidebar.',
    theme: theme(
      'backstage',
      {
        accent: '#1f5493',
        background: '#f5f5f5',
        surface: '#ffffff',
        text: '#000000',
        sidebar: '#171717',
        sidebarText: '#e8e8e8',
      },
      {
        accent: '#9cc9ff',
        background: '#333333',
        surface: '#424242',
        text: '#ffffff',
        sidebar: '#242424',
        sidebarText: '#ffffff',
      },
      {
        fontId: 'system',
        fontScale: 'md',
        radius: 'md',
        density: 'comfortable',
      },
    ),
  },
  {
    id: 'aubergine',
    name: 'Aubergine',
    description: 'Slack-style purple sidebar and blue accent.',
    theme: theme(
      'aubergine',
      {
        accent: '#1164a3',
        background: '#ffffff',
        surface: '#f8f8f8',
        text: '#1d1c1d',
        sidebar: '#3f0e40',
        sidebarText: '#ffffff',
      },
      {
        accent: '#7ec8ea',
        background: '#1a1d21',
        surface: '#222529',
        text: '#e8e8e8',
        sidebar: '#3f0e40',
        sidebarText: '#ffffff',
      },
      {
        fontId: 'inter',
        fontScale: 'md',
        radius: 'md',
        density: 'comfortable',
      },
    ),
  },
  {
    id: 'hoth',
    name: 'Hoth',
    description: 'Cool blue, light chrome in day and a deep navy at night.',
    theme: theme(
      'hoth',
      {
        accent: '#1264a3',
        background: '#f4f7fb',
        surface: '#ffffff',
        text: '#1d1c1d',
        sidebar: '#d6e6f5',
        sidebarText: '#0b3a5b',
      },
      {
        accent: '#8ecaff',
        background: '#0e1c2c',
        surface: '#173049',
        text: '#f4f7fb',
        sidebar: '#0b1520',
        sidebarText: '#e8eef5',
      },
      {
        fontId: 'ibm-plex-sans',
        fontScale: 'md',
        radius: 'lg',
        density: 'comfortable',
      },
    ),
  },
  {
    id: 'monument',
    name: 'Monument',
    description: 'Warm gold accent on a near-black sidebar.',
    theme: theme(
      'monument',
      {
        accent: '#9a6700',
        background: '#ffffff',
        surface: '#f8f8f8',
        text: '#1d1c1d',
        sidebar: '#1a1d21',
        sidebarText: '#f8f8f8',
      },
      {
        accent: '#ecb22e',
        background: '#1a1d21',
        surface: '#222529',
        text: '#f8f8f8',
        sidebar: '#0e1114',
        sidebarText: '#ffffff',
      },
      { fontId: 'inter', fontScale: 'md', radius: 'sm', density: 'compact' },
    ),
  },
  {
    id: 'high-contrast',
    name: 'High contrast',
    description:
      'Black, white, and a single strong accent. Atkinson at a larger size.',
    theme: theme(
      'high-contrast',
      {
        accent: '#0000ee',
        background: '#ffffff',
        surface: '#ffffff',
        text: '#000000',
        sidebar: '#000000',
        sidebarText: '#ffffff',
      },
      {
        accent: '#ffff00',
        background: '#000000',
        surface: '#000000',
        text: '#ffffff',
        sidebar: '#000000',
        sidebarText: '#ffff00',
      },
      {
        fontId: 'atkinson-hyperlegible',
        fontScale: 'lg',
        radius: 'sm',
        density: 'comfortable',
      },
    ),
  },
];

export const DEFAULT_THEME: ThemePreferences = cloneTheme(PRESETS[0].theme);

export const presetById = (id: string): ThemePreset | undefined =>
  PRESETS.find(preset => preset.id === id);
