import { Text } from '@backstage/ui';
import { normalizeHex } from '../colors';
import '../theme-controls.css';

export const THEME_SWATCHES = [
  '#1d1c1d',
  '#616061',
  '#ffffff',
  '#f8f8f8',
  '#e8e8e8',
  '#3f0e40',
  '#1164a3',
  '#1264a3',
  '#0b3a5b',
  '#007a5a',
  '#e01e5a',
  '#ecb22e',
  '#9a6700',
  '#1f5493',
  '#9cc9ff',
  '#000000',
  '#0000ee',
  '#ffff00',
] as const;

export interface ColorSwatchPickerProps {
  label: string;
  value: string;
  swatches?: readonly string[];
  onChange: (hex: string) => void;
}

export const ColorSwatchPicker = ({
  label,
  value,
  swatches = THEME_SWATCHES,
  onChange,
}: ColorSwatchPickerProps) => {
  const current = normalizeHex(value) ?? '#000000';
  const commit = (next: string) => {
    const hex = normalizeHex(next);
    if (hex) onChange(hex);
  };

  return (
    <div className="devex-swatch-picker" role="group" aria-label={label}>
      <Text variant="body-medium" weight="bold" as="span">
        {label}
      </Text>
      <div className="devex-swatch-row">
        {swatches.map(color => (
          <button
            key={color}
            type="button"
            className="devex-swatch"
            style={{ backgroundColor: color }}
            aria-label={`${label} ${color}`}
            aria-pressed={current === color}
            onClick={() => commit(color)}
          />
        ))}
      </div>
      <label className="devex-swatch-custom">
        <input
          type="color"
          value={current}
          aria-label={`${label} custom color`}
          data-testid={`color-${label.toLowerCase().replace(/\s+/g, '-')}`}
          onChange={event => commit(event.target.value)}
        />
        <span className="devex-swatch-hex">{current}</span>
      </label>
    </div>
  );
};
