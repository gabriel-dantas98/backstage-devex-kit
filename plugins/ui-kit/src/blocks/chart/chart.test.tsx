import { render, screen } from '@testing-library/react';
import { Chart } from './chart';

describe('Chart', () => {
  it('exposes a summary and a table alternative', () => {
    render(
      <Chart
        kind="bar"
        title="Daily cost"
        summary="payments-api peaked on Thursday."
        series={[{ key: 'usd', label: 'USD' }]}
        points={[
          { label: 'Mon', values: { usd: 120 } },
          { label: 'Thu', values: { usd: 180 } },
        ]}
      />,
    );
    expect(
      screen.getAllByText('payments-api peaked on Thursday.').length,
    ).toBeGreaterThan(0);
    expect(screen.getByRole('rowheader', { name: 'Thu' })).toBeVisible();
    expect(screen.getByRole('cell', { name: '180' })).toBeVisible();
  });
});
