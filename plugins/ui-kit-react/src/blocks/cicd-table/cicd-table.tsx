import { useEffect, useRef, useState } from 'react';
import {
  Button,
  Cell,
  CellText,
  SearchField,
  Table,
  Text,
  useTable,
  type ColumnConfig,
} from '@backstage/ui';
import { mockPipelineRuns } from './mock-pipelines';
import {
  formatDuration,
  pipelines,
  sortRuns,
  type PipelineRun,
  type PipelineStatus,
} from './pipelines';
import { StatusFilters } from '../status-filters/status-filters';
import './cicd-table.css';

export { formatDuration, sortRuns, type PipelineRun, type PipelineStatus };
export const searchRuns = pipelines.search;

export const StatusBadge = ({ status }: { status: PipelineStatus }) => (
  <span className="dx-status" data-status={status}>
    <span className="dx-dot" data-tone={pipelines.statuses[status].tone} />
    {pipelines.statuses[status].label}
  </span>
);

export interface CicdTableProps {
  /** Runs to show. Defaults to mock data so the block renders out of the box. */
  runs?: PipelineRun[];
  pageSize?: number;
  onInvestigate?: (run: PipelineRun) => void;
}

const started = (run: PipelineRun) => {
  const date = new Date(run.startedAt);
  return Number.isNaN(date.getTime())
    ? '—'
    : date.toLocaleString('en-GB', {
        day: 'numeric',
        month: 'short',
        hour: '2-digit',
        minute: '2-digit',
      });
};

function columnsFor(
  compact: boolean,
  onInvestigate?: CicdTableProps['onInvestigate'],
): ColumnConfig<PipelineRun>[] {
  const action = (run: PipelineRun) =>
    run.status === 'failed' && onInvestigate ? (
      <Button size="small" variant="primary" onPress={() => onInvestigate(run)}>
        Investigate
      </Button>
    ) : null;
  const pipeline: ColumnConfig<PipelineRun> = {
    id: 'pipeline',
    label: 'Pipeline',
    isRowHeader: true,
    width: compact ? '100%' : '32%',
    isSortable: true,
    cell: run => (
      <Cell>
        <div className="dx-run">
          <strong>
            {run.url ? <a href={run.url}>{run.pipeline}</a> : run.pipeline}
          </strong>
          <span>
            {run.branch} <code>{run.commit}</code>
          </span>
          {compact && (
            <>
              <span>
                {run.actor} · {started(run)} · {formatDuration(run.durationSec)}
              </span>
              <div className="dx-actions">
                <StatusBadge status={run.status} />
                {action(run)}
              </div>
            </>
          )}
        </div>
      </Cell>
    ),
  };
  if (compact) return [pipeline];
  return [
    pipeline,
    {
      id: 'status',
      label: 'Status',
      isSortable: true,
      cell: run => (
        <Cell>
          <StatusBadge status={run.status} />
        </Cell>
      ),
    },
    {
      id: 'duration',
      label: 'Duration',
      isSortable: true,
      cell: run => <CellText title={formatDuration(run.durationSec)} />,
    },
    {
      id: 'startedAt',
      label: 'Started',
      isSortable: true,
      cell: run => <CellText title={started(run)} description={run.actor} />,
    },
    ...(onInvestigate
      ? [
          {
            id: 'action',
            label: 'Action',
            cell: (run: PipelineRun) => <Cell>{action(run)}</Cell>,
          },
        ]
      : []),
  ];
}

export const CicdTable = ({
  runs = mockPipelineRuns,
  pageSize = 5,
  onInvestigate,
}: CicdTableProps) => {
  const root = useRef<HTMLDivElement>(null);
  const [compact, setCompact] = useState(false);
  useEffect(() => {
    if (!root.current || typeof ResizeObserver === 'undefined')
      return undefined;
    const observer = new ResizeObserver(([entry]) =>
      setCompact(entry.contentRect.width < 760),
    );
    observer.observe(root.current);
    return () => observer.disconnect();
  }, []);
  const { tableProps, search, filter } = useTable<
    PipelineRun,
    PipelineStatus | null
  >({
    mode: 'complete',
    data: runs,
    paginationOptions: {
      pageSize,
      showPageSizeOptions: !compact,
      pageSizeOptions: [...new Set([pageSize, 5, 10, 20])].sort(
        (a, b) => a - b,
      ),
    },
    filterFn: pipelines.filter,
    searchFn: searchRuns,
    sortFn: sortRuns,
  });
  const summary = pipelines.summarize(searchRuns(runs, search.value));
  return (
    <div className="dx-pipelines" ref={root}>
      <div className="dx-tools">
        <div>
          <h2>Pipelines</h2>
          {runs === mockPipelineRuns && <span>Demo data</span>}
        </div>
        <SearchField
          aria-label="Filter pipelines"
          placeholder="Search pipeline, branch, commit or actor"
          value={search.value}
          onChange={search.onChange}
        />
      </div>
      <StatusFilters
        summary={summary}
        value={filter.value}
        onChange={filter.onChange}
      />
      <div className="dx-grid">
        <Table
          {...tableProps}
          key={compact ? 'compact' : 'wide'}
          columnConfig={columnsFor(compact, onInvestigate)}
          emptyState={
            <div className="dx-actions">
              <Text color="secondary">No pipeline runs found</Text>
              {(search.value || filter.value) && (
                <Button
                  variant="secondary"
                  size="small"
                  onPress={() => {
                    search.onChange('');
                    filter.onChange(null);
                  }}
                >
                  Clear filters
                </Button>
              )}
            </div>
          }
        />
      </div>
    </div>
  );
};
