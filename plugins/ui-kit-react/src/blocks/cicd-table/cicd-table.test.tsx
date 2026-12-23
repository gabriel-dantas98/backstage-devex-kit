import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { CicdTable, searchRuns, sortRuns, formatDuration } from './cicd-table';
import { mockPipelineRuns } from './mock-pipelines';

describe('CicdTable', () => {
  it('renders first page of mock runs', () => {
    render(<CicdTable runs={mockPipelineRuns} pageSize={3} />);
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
    render(<CicdTable runs={mockPipelineRuns} pageSize={10} />);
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
  render(
    <CicdTable
      runs={mockPipelineRuns}
      pageSize={2}
      onInvestigate={investigate}
    />,
  );
  await userEvent.click(screen.getByRole('button', { name: /Failed 1/ }));
  await userEvent.click(screen.getByRole('button', { name: 'Investigate' }));
  expect(investigate).toHaveBeenCalledWith(mockPipelineRuns[2]);
  await userEvent.type(screen.getByRole('searchbox'), 'infra');
  await userEvent.click(screen.getByRole('button', { name: 'Clear filters' }));
  expect(screen.getByRole('searchbox')).toHaveValue('');
  expect(screen.getByText('api / build-and-test')).toBeInTheDocument();
});

it('shows loading and error without rows, and retries', async () => {
  const retry = jest.fn();
  const { rerender } = render(<CicdTable runs={[]} state="loading" />);
  expect(screen.getByRole('status')).toHaveTextContent('Loading');
  expect(screen.queryByRole('table')).not.toBeInTheDocument();
  rerender(<CicdTable runs={[]} state="error" onRetry={retry} />);
  expect(screen.getByRole('alert')).toHaveTextContent('Could not load');
  expect(screen.queryByText('Demo data')).not.toBeInTheDocument();
  await userEvent.click(screen.getByRole('button', { name: 'Try again' }));
  expect(retry).toHaveBeenCalledTimes(1);
});

it('labels sample data only when the host says so', () => {
  const { rerender } = render(<CicdTable runs={mockPipelineRuns} demo />);
  expect(screen.getByText('Demo data')).toBeInTheDocument();
  rerender(<CicdTable runs={mockPipelineRuns} />);
  expect(screen.queryByText('Demo data')).not.toBeInTheDocument();
});

it('links only to safe run URLs', () => {
  const [first, second] = mockPipelineRuns;
  render(
    <CicdTable
      runs={[
        { ...first, url: 'https://ci.example.com/runs/1' },
        { ...second, url: 'data:text/html,unsafe' },
      ]}
    />,
  );
  expect(screen.getAllByRole('link')).toHaveLength(1);
  expect(screen.getByRole('link', { name: first.pipeline })).toHaveAttribute(
    'href',
    'https://ci.example.com/runs/1',
  );
});

it('returns to a page that exists when live data shrinks', async () => {
  const { rerender } = render(
    <CicdTable runs={mockPipelineRuns} pageSize={5} />,
  );
  await userEvent.click(screen.getByRole('button', { name: 'Next' }));
  expect(screen.getByText('6 - 7 of 7')).toBeInTheDocument();
  rerender(<CicdTable runs={mockPipelineRuns.slice(0, 2)} pageSize={5} />);
  expect(screen.getByText('1 - 2 of 2')).toBeInTheDocument();
  expect(screen.getByText('api / build-and-test')).toBeInTheDocument();
});

it('sorts by duration across pages', async () => {
  render(<CicdTable runs={mockPipelineRuns} pageSize={2} />);
  const sort = screen.getByRole('button', { name: /Duration/ });
  await userEvent.click(sort);
  await userEvent.click(sort);
  const rows = screen.getAllByRole('row');
  expect(within(rows[1]).getByText('5m 12s')).toBeInTheDocument();
  expect(within(rows[2]).getByText('4m 20s')).toBeInTheDocument();
});
