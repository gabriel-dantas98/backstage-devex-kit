import { render, screen } from '@testing-library/react';
import { Stat } from './stat';

describe('Stat', () => {
  it('shows the label, value and hint', () => {
    render(<Stat label="Build" value="1842" hint="payments-api" tone="info" />);
    expect(screen.getByText('Build')).toBeVisible();
    expect(screen.getByText('1842')).toBeVisible();
    expect(screen.getByText('payments-api')).toBeVisible();
  });
});
