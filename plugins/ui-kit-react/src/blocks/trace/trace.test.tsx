import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { TraceWaterfall, sampleTrace, type TraceSpan } from './trace';

describe('TraceWaterfall', () => {
  it('traces a gateway timeout down to the selected issuer request and its logs', async () => {
    const user = userEvent.setup();
    const onViewLogs = jest.fn();
    render(<TraceWaterfall onViewLogs={onViewLogs} />);
    expect(
      screen.getByRole('region', { name: 'Trace ea1d0c44' }),
    ).toBeVisible();
    expect(screen.getByText('504')).toBeVisible();
    expect(screen.getByText('2 errors')).toBeVisible();
    const issuer = screen.getByRole('button', {
      name: /issuer POST .*charge, error/,
    });
    await user.click(issuer);
    expect(issuer).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByText('+199 ms')).toBeVisible();
    expect(screen.getByText('No response within 800 ms')).toBeVisible();
    expect(screen.getByText('0')).toBeVisible();
    await user.click(screen.getByRole('button', { name: 'View logs' }));
    expect(onViewLogs).toHaveBeenCalledWith(
      expect.objectContaining({
        service: 'issuer',
        status: 'error',
        durationMs: 800,
      }),
    );
  });

  it('folds child spans without changing the totals or unrelated branches', async () => {
    const user = userEvent.setup();
    render(<TraceWaterfall />);
    await user.click(screen.getByRole('button', { name: /rules-db/ }));
    await user.click(
      screen.getByRole('button', { name: /Collapse POST .*score/ }),
    );
    expect(
      screen.queryByRole('button', { name: /rules-db/ }),
    ).not.toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: /fraud-api/, pressed: true }),
    ).toBeVisible();
    expect(screen.getByRole('button', { name: /TLS handshake/ })).toBeVisible();
    expect(screen.getByText('7 spans')).toBeVisible();
    await user.click(
      screen.getByRole('button', { name: /Collapse POST .*charge/ }),
    );
    expect(
      screen.getByRole('button', { name: /fraud-api/, pressed: true }),
    ).toBeVisible();
    await user.click(
      screen.getByRole('button', { name: /Expand POST .*score/ }),
    );
    expect(screen.getByRole('button', { name: /rules-db/ })).toBeVisible();
  });

  it('positions concurrent spans on a common scale using absolute offsets', () => {
    const first: TraceSpan = {
      id: 'one',
      service: 'jobs',
      operation: 'GET running',
      status: 'ok',
      startMs: 0,
      durationMs: 5,
    };
    const second: TraceSpan = {
      ...first,
      id: 'two',
      operation: 'GET stopped',
      startMs: 2.5,
      durationMs: 7.5,
    };
    render(<TraceWaterfall trace={{ id: 'queue', spans: [first, second] }} />);
    const row = screen.getByRole('button', {
      name: /GET stopped, ok, starts at 2.5 ms, duration 7.5 ms/,
    });
    expect(row.querySelector('.dx-trace-track > span')).toHaveStyle({
      left: '25%',
      width: '75%',
    });
    expect(
      screen.queryByRole('button', { name: 'View logs' }),
    ).not.toBeInTheDocument();
  });

  it('handles empty data, invalid times and duplicate span IDs', () => {
    const first = sampleTrace.spans[0];
    const { rerender } = render(
      <TraceWaterfall trace={{ id: 'empty', spans: [] }} />,
    );
    expect(screen.getByRole('status')).toHaveTextContent('No spans');
    rerender(
      <TraceWaterfall
        trace={{ id: 'invalid', spans: [{ ...first, startMs: -1 }] }}
      />,
    );
    expect(screen.getByRole('status')).toHaveTextContent('non-negative');
    rerender(
      <TraceWaterfall trace={{ id: 'duplicate', spans: [first, first] }} />,
    );
    expect(screen.getByRole('status')).toHaveTextContent('unique IDs');
  });
});
