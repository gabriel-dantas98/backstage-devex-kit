import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { metricWindow } from './model';
import {
  demoLogs,
  demoMetrics,
  LogViewer,
  MetricsChart,
} from './observability';

afterEach(() => jest.restoreAllMocks());

describe('LogViewer', () => {
  it('distinguishes a query snapshot from a stream', () => {
    render(<LogViewer entries={[]} snapshot />);
    expect(screen.getByText('Snapshot')).toBeVisible();
    expect(screen.queryByRole('button', { name: /tail/i })).toBeNull();
    expect(screen.getByText('No log entries yet')).toBeVisible();
  });

  it('combines severity with search and exposes the selected log as JSON', async () => {
    const user = userEvent.setup();
    const write = jest
      .spyOn(navigator.clipboard, 'writeText')
      .mockResolvedValue();
    render(<LogViewer />);
    const search = screen.getByRole('searchbox', { name: 'Search logs' });
    await user.type(search, 'PAYMENTS-API');
    await user.selectOptions(screen.getByRole('combobox'), 'error');
    expect(screen.getByText('2 entries · UTC')).toBeVisible();
    await user.click(screen.getByRole('button', { name: /504/ }));
    expect(screen.getByText('production')).toBeVisible();
    await user.click(screen.getByRole('button', { name: 'Copy JSON' }));
    expect(write).toHaveBeenCalledWith(JSON.stringify(demoLogs[6], null, 2));
    await user.clear(search);
    await user.type(search, 'missing');
    expect(screen.getByText('No matching entries')).toBeVisible();
    await user.click(screen.getByRole('button', { name: 'Clear filters' }));
    expect(screen.getByText('12 entries · UTC')).toBeVisible();
    await user.type(search, 'ea1d0c43');
    expect(screen.getByText('6 entries · UTC')).toBeVisible();
  });

  it('opens the selected trace only when a trace handler is provided', async () => {
    const user = userEvent.setup();
    const onTrace = jest.fn();
    const { rerender } = render(<LogViewer />);
    await user.click(screen.getByRole('button', { name: /504/ }));
    expect(
      screen.queryByRole('button', { name: 'Open trace' }),
    ).not.toBeInTheDocument();
    rerender(<LogViewer onTrace={onTrace} />);
    await user.click(screen.getByRole('button', { name: 'Open trace' }));
    expect(onTrace).toHaveBeenCalledWith('ea1d0c44');
  });

  it('holds a snapshot while a user is inspecting a row and catches up on resume', async () => {
    const user = userEvent.setup();
    const { rerender } = render(<LogViewer entries={demoLogs.slice(0, 1)} />);
    await user.click(screen.getByRole('button', { name: /orders/ }));
    rerender(<LogViewer entries={demoLogs} />);
    expect(screen.getByText('1 entry · UTC')).toBeVisible();
    await user.click(screen.getByRole('button', { name: 'Start tail' }));
    expect(screen.getByText('12 entries · UTC')).toBeVisible();
    expect(screen.queryByText('production')).not.toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Pause tail' }));
    rerender(<LogViewer entries={[]} />);
    expect(screen.getByText('12 entries · UTC')).toBeVisible();
    await user.click(screen.getByRole('button', { name: 'Start tail' }));
    expect(screen.getByText('No log entries yet')).toBeVisible();
  });
  it('streams deterministic local examples only when requested', async () => {
    jest.useFakeTimers();
    try {
      const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
      render(<LogViewer />);
      await user.click(screen.getByRole('button', { name: 'Start tail' }));
      act(() => jest.advanceTimersByTime(2400));
      expect(screen.getByText('13 entries · UTC')).toBeVisible();
      await user.click(screen.getByRole('button', { name: 'Pause tail' }));
      act(() => jest.advanceTimersByTime(4800));
      expect(screen.getByText('13 entries · UTC')).toBeVisible();
    } finally {
      jest.useRealTimers();
    }
  });
});

describe('MetricsChart', () => {
  it('uses the latest valid timestamp as the range end and sorts the window', () => {
    const invalid = { ...demoMetrics[0], timestamp: NaN };
    const points = [demoMetrics[13], demoMetrics[1], demoMetrics[0], invalid];
    expect(metricWindow(points, 1)).toEqual([demoMetrics[1], demoMetrics[13]]);
    expect(points[0]).toEqual(demoMetrics[13]);
  });
  it('changes ranges, toggles series and offers precise values as a table', async () => {
    const user = userEvent.setup();
    jest.spyOn(Element.prototype, 'clientWidth', 'get').mockReturnValue(700);
    jest.spyOn(Element.prototype, 'clientHeight', 'get').mockReturnValue(228);
    render(<MetricsChart />);
    expect(screen.getByText('View data (73)')).toBeVisible();
    await user.click(screen.getByRole('button', { name: '1h' }));
    await user.click(screen.getByText('View data (13)'));
    expect(
      screen.getByRole('rowheader', { name: '2026-06-12 14:30' }),
    ).toBeVisible();
    expect(screen.getByRole('cell', { name: '428' })).toBeVisible();
    const traffic = screen.getByRole('button', { name: /Traffic/ });
    await user.click(traffic);
    expect(traffic).toHaveAttribute('aria-pressed', 'false');
    await user.click(traffic);
    expect(traffic).toHaveAttribute('aria-pressed', 'true');
  });
  it('keeps empty results distinct from zero values', () => {
    render(<MetricsChart points={[]} />);
    expect(screen.getByText('No measurements available')).toBeVisible();
  });
});
