import { useState } from 'react';
import {
  Badge,
  Cell,
  CellText,
  Flex,
  SearchField,
  Table,
  Text,
  useTable,
  type ColumnConfig,
  type SortDescriptor,
} from '@backstage/ui';
import { mockPipelineRuns } from './mock-pipelines';
import './cicd-table.css';

export type PipelineStatus =
  | 'success'
  | 'failed'
  | 'running'
  | 'queued'
  | 'canceled';

export interface PipelineRun {
  id: string;
  pipeline: string;
  branch: string;
  commit: string;
  actor: string;
  status: PipelineStatus;
  durationSec: number;
  startedAt: string;
  url?: string;
}

export const formatDuration = (seconds: number): string => {
  if (seconds <= 0) return '-';
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return m > 0 ? `${m}m ${String(s).padStart(2, '0')}s` : `${s}s`;
};

const statusLabel: Record<PipelineStatus, string> = {
  success: 'Success',
  failed: 'Failed',
  running: 'Running',
  queued: 'Queued',
  canceled: 'Canceled',
};

export const StatusBadge = ({ status }: { status: PipelineStatus }) => (
  <Badge size="small" data-status={status}>
    {statusLabel[status]}
  </Badge>
);

const columns: readonly ColumnConfig<PipelineRun>[] = [
  {
    id: 'pipeline',
    label: 'Pipeline',
    isRowHeader: true,
    isSortable: true,
    cell: run => (
      <CellText
        title={run.pipeline}
        description={`${run.branch} @ ${run.commit}`}
        href={run.url}
      />
    ),
  },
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
    id: 'actor',
    label: 'Triggered by',
    cell: run => <CellText title={run.actor} />,
  },
];

const sortValue = (run: PipelineRun, column: string | number) =>
  column === 'duration'
    ? run.durationSec
    : String(run[column as keyof PipelineRun] ?? '');

export const sortRuns = (data: PipelineRun[], sort: SortDescriptor) =>
  [...data].sort((a, b) => {
    const av = sortValue(a, sort.column);
    const bv = sortValue(b, sort.column);
    let cmp = 0;
    if (av < bv) cmp = -1;
    else if (av > bv) cmp = 1;
    return sort.direction === 'descending' ? -cmp : cmp;
  });

export const searchRuns = (data: PipelineRun[], search: string) => {
  const q = search.trim().toLowerCase();
  return q
    ? data.filter(r =>
        `${r.pipeline} ${r.branch} ${r.commit} ${r.actor} ${r.status}`
          .toLowerCase()
          .includes(q),
      )
    : data;
};

export interface CicdTableProps {
  /** Runs to show. Defaults to mock data so the block renders out of the box. */
  runs?: PipelineRun[];
  pageSize?: number;
}

export const CicdTable = ({
  runs = mockPipelineRuns,
  pageSize = 5,
}: CicdTableProps) => {
  const [data] = useState(runs);
  const { tableProps, search } = useTable<PipelineRun>({
    mode: 'complete',
    data,
    paginationOptions: {
      pageSize,
      pageSizeOptions: [...new Set([pageSize, 5, 10, 20])].sort(
        (a, b) => a - b,
      ),
    },
    sortFn: sortRuns,
    searchFn: searchRuns,
  });

  return (
    <Flex direction="column" gap="3">
      <Flex justify="between" align="center">
        <Text variant="title-small" as="h3">
          Pipelines
        </Text>
        <SearchField
          aria-label="Filter pipelines"
          size="small"
          value={search.value}
          onChange={search.onChange}
        />
      </Flex>
      <Table
        {...tableProps}
        columnConfig={columns}
        emptyState={<Text color="secondary">No pipeline runs found</Text>}
      />
    </Flex>
  );
};
