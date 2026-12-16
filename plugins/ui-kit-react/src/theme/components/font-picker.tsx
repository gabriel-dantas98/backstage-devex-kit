import { useEffect } from 'react';
import { Radio, RadioGroup } from '@backstage/ui';
import { ensureFont, fontById, UI_FONTS } from '../fonts';
import type { FontId, FontScale } from '../types';
import '../theme-controls.css';

const SCALES: readonly { id: FontScale; label: string }[] = [
  { id: 'sm', label: 'Small' },
  { id: 'md', label: 'Medium' },
  { id: 'lg', label: 'Large' },
];

export interface FontPickerProps {
  fontId: FontId;
  fontScale: FontScale;
  onFontChange: (fontId: FontId) => void;
  onScaleChange: (fontScale: FontScale) => void;
}

const asFontId = (value: string): FontId | undefined =>
  UI_FONTS.find(font => font.id === value)?.id;

const asScale = (value: string): FontScale | undefined =>
  SCALES.find(scale => scale.id === value)?.id;

export const FontPicker = ({
  fontId,
  fontScale,
  onFontChange,
  onScaleChange,
}: FontPickerProps) => {
  useEffect(() => {
    ensureFont(fontId);
  }, [fontId]);

  return (
    <div className="devex-font-picker">
      <RadioGroup
        label="Font"
        value={fontId}
        onChange={value => {
          const next = asFontId(value);
          if (next) onFontChange(next);
        }}
      >
        {UI_FONTS.map(font => (
          <Radio
            key={font.id}
            value={font.id}
            style={font.id === fontId ? { fontFamily: font.stack } : undefined}
          >
            {font.label}
          </Radio>
        ))}
      </RadioGroup>
      <RadioGroup
        label="Base size"
        value={fontScale}
        onChange={value => {
          const next = asScale(value);
          if (next) onScaleChange(next);
        }}
      >
        {SCALES.map(scale => (
          <Radio key={scale.id} value={scale.id}>
            {scale.label}
          </Radio>
        ))}
      </RadioGroup>
      <span className="devex-swatch-hex">{fontById(fontId).stack}</span>
    </div>
  );
};
