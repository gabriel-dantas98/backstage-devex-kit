import { useEffect, useRef, useState } from 'react';
import {
  formatDuration,
  pipelines,
  sortRuns,
  type PipelineRun,
  type PipelineStatus,
} from './pipelines';
import { sanitizeHref } from '../markdown/sanitize-href';
import { Button } from '../primitives/button';
import { Pagination } from '../primitives/pagination';
import { SearchInput } from '../primitives/search-input';
import {
  SortableTable,
  type TableColumn,
  type TableSort,
} from '../primitives/sortable-table';
import { StatusFilters } from '../status-filters/status-filters';
import '../tokens/tokens.css';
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
  /** The host always supplies the runs. Pass `[]` when there are none. */
  runs: PipelineRun[];
  /** Labels the table as sample data. */
  demo?: boolean;
  state?: 'ready' | 'loading' | 'error';
  /** Shown as a Try again button in the error state. */
  onRetry?: () => void;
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

const PipelineName = ({ run }: { run: PipelineRun }) => {
  const href = sanitizeHref(run.url);
  return href ? <a href={href}>{run.pipeline}</a> : <>{run.pipeline}</>;
};

function columnsFor(
  compact: boolean,
  onInvestigate?: CicdTableProps['onInvestigate'],
): TableColumn<PipelineRun>[] {
  const action = (run: PipelineRun) =>
    run.status === 'failed' && onInvestigate ? (
      <Button variant="primary" onClick={() => onInvestigate(run)}>
        Investigate
      </Button>
    ) : null;
  const pipeline: TableColumn<PipelineRun> = {
    id: 'pipeline',
    label: 'Pipeline',
    rowHeader: true,
    sortable: true,
    width: compact ? '100%' : '32%',
    cell: run => (
      <div className="dx-run">
        <strong>
          <PipelineName run={run} />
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
    ),
  };
  if (compact) return [pipeline];
  return [
    pipeline,
    {
      id: 'status',
      label: 'Status',
      sortable: true,
      cell: run => <StatusBadge status={run.status} />,
    },
    {
      id: 'duration',
      label: 'Duration',
      sortable: true,
      cell: run => formatDuration(run.durationSec),
    },
    {
      id: 'startedAt',
      label: 'Started',
      sortable: true,
      cell: run => (
        <div className="dx-run">
          {started(run)}
          <span>{run.actor}</span>
        </div>
      ),
    },
    ...(onInvestigate ? [{ id: 'action', label: 'Action', cell: action }] : []),
  ];
}

export const CicdTable = ({
  runs,
  demo = false,
  state = 'ready',
  onRetry,
  pageSize = 5,
  onInvestigate,
}: CicdTableProps) => {
  const root = useRef<HTMLDivElement>(null);
  const [compact, setCompact] = useState(false);
  const [query, setQuery] = useState('');
  const [status, setStatus] = useState<PipelineStatus | null>(null);
  const [sort, setSort] = useState<TableSort | null>(null);
  const [size, setSize] = useState(pageSize);
  const [requestedPage, setPage] = useState(0);
  useEffect(() => {
    if (!root.current || typeof ResizeObserver === 'undefined')
      return undefined;
    const observer = new ResizeObserver(([entry]) =>
      setCompact(entry.contentRect.width < 760),
    );
    observer.observe(root.current);
    return () => observer.disconnect();
  }, []);

  const found = searchRuns(runs, query);
  const matches = pipelines.filter(found, status);
  const sorted = sort ? sortRuns(matches, sort) : matches;
  // Live data can shrink while the user is on a later page.
  const page = Math.min(
    requestedPage,
    Math.max(0, Math.ceil(sorted.length / size) - 1),
  );
  const search = (value: string) => {
    setQuery(value);
    setPage(0);
  };
  const select = (value: PipelineStatus | null) => {
    setStatus(value);
    setPage(0);
  };

  return (
    <div className="dx-pipelines" ref={root}>
      <div className="dx-tools">
        <div>
          <h2>Pipelines</h2>
          {demo && <span>Demo data</span>}
        </div>
        {state === 'ready' && (
          <SearchInput
            label="Filter pipelines"
            placeholder="Search pipeline, branch, commit or actor"
            value={query}
            onChange={search}
          />
        )}
      </div>
      {state === 'loading' && <p role="status">Loading pipeline runs…</p>}
      {state === 'error' && (
        <div className="dx-actions" role="alert">
          Could not load pipeline runs.
          {onRetry && <Button onClick={onRetry}>Try again</Button>}
        </div>
      )}
      {state === 'ready' && (
        <>
          <StatusFilters
            summary={pipelines.summarize(found)}
            value={status}
            onChange={select}
          />
          <div className="dx-grid">
            <SortableTable
              label="Pipeline runs"
              columns={columnsFor(compact, onInvestigate)}
              rows={sorted.slice(page * size, (page + 1) * size)}
              rowKey={run => run.id}
              sort={sort}
              onSortChange={next => {
                setSort(next);
                setPage(0);
              }}
              empty={
                <div className="dx-actions">
                  No pipeline runs found
                  {(query || status) && (
                    <Button
                      onClick={() => {
                        search('');
                        select(null);
                      }}
                    >
                      Clear filters
                    </Button>
                  )}
                </div>
              }
            />
            <Pagination
              page={page}
              pageSize={size}
              total={sorted.length}
              onPageChange={setPage}
              pageSizeOptions={
                compact
                  ? undefined
                  : [...new Set([pageSize, 5, 10, 20])].sort((a, b) => a - b)
              }
              onPageSizeChange={next => {
                setSize(next);
                setPage(0);
              }}
            />
          </div>
        </>
      )}
    </div>
  );
};
