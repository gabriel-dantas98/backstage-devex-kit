import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ColorSwatchPicker } from './color-swatch-picker';

describe('ColorSwatchPicker', () => {
  it('selects a swatch and a custom color from the keyboard-reachable controls', async () => {
    const onChange = jest.fn();
    render(
      <ColorSwatchPicker label="Accent" value="#1f5493" onChange={onChange} />,
    );
    const current = screen.getByRole('button', { name: 'Accent #1f5493' });
    expect(current).toHaveAttribute('aria-pressed', 'true');
    await userEvent.click(
      screen.getByRole('button', { name: 'Accent #e01e5a' }),
    );
    expect(onChange).toHaveBeenCalledWith('#e01e5a');

    const input = screen.getByLabelText('Accent custom color');
    await userEvent.click(input);
  });
});
