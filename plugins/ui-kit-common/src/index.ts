/** Wire types only. The registry blocks also work in apps without this package. */
export const HUB_PLUGIN_ID = 'ui-kit';

export interface Workload {
  namespace: string;
  name: string;
  desired: number;
  ready: number;
  updated: number;
  images: string[];
}

export interface Application {
  name: string;
  sync: string;
  health: string;
  revision: string;
  message?: string;
}

export interface PullRequest {
  repository: string;
  number: number;
  title: string;
  state: 'open' | 'draft' | 'merged' | 'closed';
  author: string;
  source: string;
  target: string;
  description?: string;
  partial?: boolean;
  files: readonly { path: string; patch?: string }[];
}

export interface MetricPoint {
  timestamp: number;
  latencyMs: number;
  requestsPerSecond: number;
}

export interface LogEntry {
  id: string;
  timestamp: string;
  service: string;
  level: 'info' | 'warn' | 'error' | 'debug';
  message: string;
  metadata?: Record<string, string | number | boolean>;
}

export interface TraceSpan {
  id: string;
  operation: string;
  service: string;
  status: 'ok' | 'error';
  startMs: number;
  durationMs: number;
  attributes?: Readonly<Record<string, string | number | boolean>>;
  children?: readonly TraceSpan[];
}
export interface RequestTrace {
  id: string;
  spans: readonly TraceSpan[];
}

export interface SourceData {
  kubernetes: Workload;
  argo: Application;
  github: PullRequest | null;
  prometheus: MetricPoint[];
  loki: LogEntry[];
  tempo: RequestTrace;
}

export type Source = keyof SourceData;
export interface ConnectedService {
  id: string;
  name: string;
  owner: string;
  environment: string;
  sources: Source[];
}

export {
  catalogReport,
  reportPlan,
  reportPlanSchema,
  type CatalogReport,
} from './reportPlan';
