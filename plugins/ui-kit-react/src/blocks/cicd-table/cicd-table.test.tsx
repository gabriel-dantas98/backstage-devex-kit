import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { CicdTable, searchRuns, sortRuns, formatDuration } from './cicd-table';
import { mockPipelineRuns } from './mock-pipelines';

describe('CicdTable', () => {
  it('renders first page of mock runs', () => {
    render(<CicdTable pageSize={3} />);
    const rows = screen.getAllByRole('row');
    expect(rows.length).toBe(4); // header + 3
    expect(screen.getByText('api / build-and-test')).toBeInTheDocument();
    expect(screen.queryByText('web / e2e')).not.toBeInTheDocument();
  });

  it('reflects runs prop updates', () => {
    const { rerender } = render(
      <CicdTable runs={mockPipelineRuns.slice(0, 2)} pageSize={10} />,
    );
    expect(screen.getByText('api / build-and-test')).toBeInTheDocument();
    expect(screen.queryByText('infra / plan')).not.toBeInTheDocument();

    rerender(<CicdTable runs={[]} pageSize={10} />);
    expect(screen.getByText('No pipeline runs found')).toBeInTheDocument();
  });

  it('filters by search', async () => {
    render(<CicdTable pageSize={10} />);
    await userEvent.type(screen.getByRole('searchbox'), 'infra');
    const rows = screen.getAllByRole('row');
    expect(rows.length).toBe(3); // header + infra plan/apply
    expect(within(rows[1]).getByText('infra / plan')).toBeInTheDocument();
  });

  it('helpers', () => {
    expect(formatDuration(0)).toBe('-');
    expect(formatDuration(312)).toBe('5m 12s');
    expect(searchRuns(mockPipelineRuns, 'FAILED')).toHaveLength(1);
    const sorted = sortRuns(mockPipelineRuns, {
      column: 'duration',
      direction: 'descending',
    });
    expect(sorted[0].durationSec).toBe(312);
  });
});

it('filters across pages, clears empty results, and passes the selected failure to its host', async () => {
  const investigate = jest.fn();
  render(<CicdTable pageSize={2} onInvestigate={investigate} />);
  await userEvent.click(screen.getByRole('button', { name: /Failed 1/ }));
  await userEvent.click(screen.getByRole('button', { name: 'Investigate' }));
  expect(investigate).toHaveBeenCalledWith(mockPipelineRuns[2]);
  await userEvent.type(screen.getByRole('searchbox'), 'infra');
  await userEvent.click(screen.getByRole('button', { name: 'Clear filters' }));
  expect(screen.getByRole('searchbox')).toHaveValue('');
  expect(screen.getByText('api / build-and-test')).toBeInTheDocument();
});
