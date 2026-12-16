import { useState } from 'react';
import { Flex, Link, Text } from '@backstage/ui';
import { DEFAULT_THEME } from '../presets';
import { cloneTheme } from '../codec';
import type { PaletteKey, ThemePreferences } from '../types';
import { useThemePreview } from '../use-theme-preview';
import { ColorSwatchPicker } from './color-swatch-picker';
import { ContrastBadge } from './contrast-badge';
import { FontPicker } from './font-picker';
import { ThemePreviewCard } from './theme-preview-card';
import { contrastPairs } from '../contrast';

/** Live gallery of the theme controls. Does not persist. */
export const ThemeShowcase = () => {
  const [theme, setTheme] = useState<ThemePreferences>(() =>
    cloneTheme(DEFAULT_THEME),
  );
  useThemePreview(theme);

  const setColor = (key: PaletteKey, value: string) => {
    setTheme(current => ({
      ...current,
      presetId: 'custom',
      light: { ...current.light, [key]: value },
    }));
  };

  return (
    <Flex direction="column" gap="4">
      <Text variant="title-small" as="h2">
        Theme controls
      </Text>
      <Text variant="body-small" color="secondary">
        Building blocks used by the theme customizer. Edits preview live and are
        not saved. <Link href="/theme-customizer">Open the customizer</Link>
      </Text>
      <Flex className="devex-theme-layout" gap="6" align="start">
        <Flex direction="column" gap="4">
          <ColorSwatchPicker
            label="Accent"
            value={theme.light.accent}
            onChange={value => setColor('accent', value)}
          />
          <FontPicker
            fontId={theme.fontId}
            fontScale={theme.fontScale}
            onFontChange={fontId =>
              setTheme(current => ({ ...current, fontId }))
            }
            onScaleChange={fontScale =>
              setTheme(current => ({ ...current, fontScale }))
            }
          />
        </Flex>
        <Flex direction="column" gap="3">
          <ThemePreviewCard
            palette={theme.light}
            fontId={theme.fontId}
            radius={theme.radius}
          />
          <Flex className="devex-theme-contrast" gap="2">
            {contrastPairs(theme.light).map(pair => (
              <ContrastBadge key={pair.id} pair={pair} />
            ))}
          </Flex>
        </Flex>
      </Flex>
    </Flex>
  );
};
