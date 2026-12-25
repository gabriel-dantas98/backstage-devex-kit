import { createStatusEngine } from '../status-filters/status-engine';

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
  /** Catalog component this run belongs to, such as `component:default/api`. */
  entityRef?: string;
  /** Only include a short, sanitized excerpt approved for sharing. */
  evidence?: string;
}

export const formatDuration = (seconds: number): string => {
  if (seconds <= 0) return '-';
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return m > 0 ? `${m}m ${String(s).padStart(2, '0')}s` : `${s}s`;
};

const sortValue = (run: PipelineRun, column: string | number) =>
  column === 'duration'
    ? run.durationSec
    : String(run[column as keyof PipelineRun] ?? '');

export const sortRuns = (
  data: PipelineRun[],
  sort: { column: string | number; direction: 'ascending' | 'descending' },
) =>
  [...data].sort((a, b) => {
    const av = sortValue(a, sort.column);
    const bv = sortValue(b, sort.column);
    let cmp = 0;
    if (av < bv) cmp = -1;
    else if (av > bv) cmp = 1;
    return sort.direction === 'descending' ? -cmp : cmp;
  });

export const pipelines = createStatusEngine<PipelineRun, PipelineStatus>({
  statuses: {
    failed: { label: 'Failed', tone: 'danger' },
    running: { label: 'Running', tone: 'info' },
    queued: { label: 'Queued', tone: 'warning' },
    success: { label: 'Success', tone: 'success' },
    canceled: { label: 'Canceled', tone: 'neutral' },
  },
  statusOf: run => run.status,
  searchText: run =>
    [run.pipeline, run.branch, run.commit, run.actor, run.status].join(' '),
});

export function pipelineHealth(runs: readonly PipelineRun[]) {
  const { total, counts, facets } = pipelines.summarize(runs);
  if (!total) return { text: 'No pipeline runs', color: 'secondary' } as const;
  if (counts.success === total)
    return { text: 'All green', color: 'success' } as const;
  const issue = facets.find(f => f.count > 0 && f.key !== 'success')!;
  return {
    text: `${issue.count} ${issue.key}`,
    color: counts.failed ? ('danger' as const) : ('secondary' as const),
  };
}
