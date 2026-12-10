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

const comfortable = {
  fontId: 'inter' as const,
  fontScale: 'md' as const,
  radius: 'md' as const,
  density: 'comfortable' as const,
};

export interface ThemeCredit {
  name: string;
  license: 'MIT';
  sourceUrl: string;
  /** Modes we derived rather than taking from the upstream theme. */
  derivedVariants?: readonly ('light' | 'dark')[];
}

export interface ThemePreset {
  id: string;
  name: string;
  description: string;
  credit?: ThemeCredit;
  theme: ThemePreferences;
}

export const presetCreditText = (preset: ThemePreset): string => {
  if (!preset.credit) return preset.description;
  const derived = preset.credit.derivedVariants?.includes('light')
    ? ' Light derivado / derived.'
    : '';
  return `Inspired by ${preset.credit.name} (${preset.credit.license}).${derived}`;
};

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
    id: 'github',
    name: 'GitHub',
    description: 'Inspired by GitHub (MIT).',
    credit: {
      name: 'GitHub',
      license: 'MIT',
      sourceUrl: 'https://github.com/primer/primitives',
    },
    theme: theme(
      'github',
      {
        accent: '#0969da',
        background: '#ffffff',
        surface: '#f6f8fa',
        text: '#1f2328',
        sidebar: '#f6f8fa',
        sidebarText: '#1f2328',
      },
      {
        accent: '#4493f8',
        background: '#0d1117',
        surface: '#151b23',
        text: '#f0f6fc',
        sidebar: '#010409',
        sidebarText: '#f0f6fc',
      },
      comfortable,
    ),
  },
  {
    id: 'one-dark-pro',
    name: 'One Dark Pro',
    description: 'Inspired by One Dark Pro (MIT). Light derivado / derived.',
    credit: {
      name: 'One Dark Pro',
      license: 'MIT',
      sourceUrl: 'https://github.com/Binaryify/OneDark-Pro',
      derivedVariants: ['light'],
    },
    theme: theme(
      'one-dark-pro',
      {
        accent: '#2f66e0',
        background: '#fafafa',
        surface: '#ffffff',
        text: '#383a42',
        sidebar: '#eaeaeb',
        sidebarText: '#383a42',
      },
      {
        accent: '#61afef',
        background: '#282c34',
        surface: '#2c313a',
        text: '#abb2bf',
        sidebar: '#21252b',
        sidebarText: '#abb2bf',
      },
      comfortable,
    ),
  },
  {
    id: 'dracula',
    name: 'Dracula',
    description: 'Inspired by Dracula (MIT).',
    credit: {
      name: 'Dracula',
      license: 'MIT',
      sourceUrl: 'https://github.com/dracula/visual-studio-code',
    },
    theme: theme(
      'dracula',
      {
        accent: '#6c4bc0',
        background: '#f8f8f2',
        surface: '#ffffff',
        text: '#282a36',
        sidebar: '#282a36',
        sidebarText: '#f8f8f2',
      },
      {
        accent: '#bd93f9',
        background: '#282a36',
        surface: '#343746',
        text: '#f8f8f2',
        sidebar: '#21222c',
        sidebarText: '#f8f8f2',
      },
      comfortable,
    ),
  },
  {
    id: 'tokyo-night',
    name: 'Tokyo Night',
    description: 'Inspired by Tokyo Night (MIT).',
    credit: {
      name: 'Tokyo Night',
      license: 'MIT',
      sourceUrl: 'https://github.com/enkia/tokyo-night-vscode-theme',
    },
    theme: theme(
      'tokyo-night',
      {
        accent: '#2959aa',
        background: '#e6e7ed',
        surface: '#f0f1f5',
        text: '#343b59',
        sidebar: '#d6d8df',
        sidebarText: '#363c4d',
      },
      {
        accent: '#7aa2f7',
        background: '#1a1b26',
        surface: '#202330',
        text: '#a9b1d6',
        sidebar: '#16161e',
        sidebarText: '#a9b1d6',
      },
      comfortable,
    ),
  },
  {
    id: 'catppuccin',
    name: 'Catppuccin',
    description: 'Inspired by Catppuccin (MIT).',
    credit: {
      name: 'Catppuccin',
      license: 'MIT',
      sourceUrl: 'https://github.com/catppuccin/palette',
    },
    theme: theme(
      'catppuccin',
      {
        accent: '#1d63ee',
        background: '#eff1f5',
        surface: '#ffffff',
        text: '#4c4f69',
        sidebar: '#dce0e8',
        sidebarText: '#4c4f69',
      },
      {
        accent: '#89b4fa',
        background: '#1e1e2e',
        surface: '#313244',
        text: '#cdd6f4',
        sidebar: '#181825',
        sidebarText: '#cdd6f4',
      },
      comfortable,
    ),
  },
  {
    id: 'nord',
    name: 'Nord',
    description: 'Inspired by Nord (MIT). Light derivado / derived.',
    credit: {
      name: 'Nord',
      license: 'MIT',
      sourceUrl: 'https://github.com/nordtheme/nord',
      derivedVariants: ['light'],
    },
    theme: theme(
      'nord',
      {
        accent: '#4c6a8f',
        background: '#eceff4',
        surface: '#ffffff',
        text: '#2e3440',
        sidebar: '#2e3440',
        sidebarText: '#eceff4',
      },
      {
        accent: '#88c0d0',
        background: '#2e3440',
        surface: '#3b4252',
        text: '#eceff4',
        sidebar: '#292e39',
        sidebarText: '#e5e9f0',
      },
      comfortable,
    ),
  },
  {
    id: 'gruvbox',
    name: 'Gruvbox',
    description: 'Inspired by Gruvbox (MIT). Original palette by morhetz.',
    credit: {
      name: 'Gruvbox',
      license: 'MIT',
      sourceUrl: 'https://github.com/jdinhify/vscode-theme-gruvbox',
    },
    theme: theme(
      'gruvbox',
      {
        accent: '#076678',
        background: '#fbf1c7',
        surface: '#f2e5bc',
        text: '#3c3836',
        sidebar: '#ebdbb2',
        sidebarText: '#3c3836',
      },
      {
        accent: '#83a598',
        background: '#282828',
        surface: '#32302f',
        text: '#ebdbb2',
        sidebar: '#1d2021',
        sidebarText: '#ebdbb2',
      },
      comfortable,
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
