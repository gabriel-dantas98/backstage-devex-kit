import { createStatusEngine } from '../status-filters/status-engine';

export type LogLevel = 'info' | 'warn' | 'error' | 'debug';

export interface LogEntry {
  id: string;
  /** ISO 8601 timestamp including the UTC offset. */
  timestamp: string;
  service: string;
  level: LogLevel;
  message: string;
  metadata?: Record<string, string | number | boolean>;
}

export interface MetricPoint {
  /** Unix timestamp in milliseconds. */
  timestamp: number;
  latencyMs: number;
  requestsPerSecond: number;
}

export const logs = createStatusEngine<LogEntry, LogLevel>({
  statuses: {
    error: { label: 'Error', tone: 'danger' },
    warn: { label: 'Warn', tone: 'warning' },
    info: { label: 'Info', tone: 'info' },
    debug: { label: 'Debug', tone: 'neutral' },
  },
  statusOf: entry => entry.level,
  searchText: entry =>
    [
      entry.service,
      entry.message,
      entry.level,
      entry.timestamp,
      ...Object.entries(entry.metadata ?? {}).flat(),
    ].join(' '),
});

/** Anchor historical and replay windows to the latest available measurement. */
export function metricWindow(points: readonly MetricPoint[], hours: number) {
  const valid = points.filter(
    point =>
      Number.isFinite(new Date(point.timestamp).getTime()) &&
      Number.isFinite(point.latencyMs) &&
      Number.isFinite(point.requestsPerSecond),
  );
  const end = valid.reduce(
    (latest, point) => Math.max(latest, point.timestamp),
    -Infinity,
  );
  return valid
    .filter(point => point.timestamp >= end - hours * 3600000)
    .sort((a, b) => a.timestamp - b.timestamp);
}

const origin = Date.UTC(2026, 5, 12, 14, 30);
const samples: [LogLevel, string, string][] = [
  ['info', 'gateway', 'GET /v1/orders/1842  200 · 24 ms'],
  ['debug', 'payments-api', 'Loaded routing policy from cache'],
  ['info', 'checkout', 'POST /v1/checkout  201 · 116 ms'],
  ['warn', 'payments-api', 'Pool usage above threshold · 42/48 connections'],
  ['info', 'worker', 'Published order.created to partition 03'],
  ['info', 'gateway', 'GET /health  200 · 3 ms'],
  ['error', 'payments-api', 'POST /v1/authorize  504 · upstream timeout'],
  ['warn', 'checkout', 'Retry scheduled in 250 ms · attempt 2 of 3'],
  ['debug', 'payments-api', 'Connected to primary · 18 ms'],
  ['info', 'checkout', 'POST /v1/authorize  200 · 91 ms'],
  ['info', 'worker', 'Acknowledged payment.authorized'],
  ['error', 'payments-api', 'POST /v1/capture  503 · connection unavailable'],
];

export function sampleLog(index: number): LogEntry {
  const [level, service, message] = samples[index % samples.length];
  return {
    id: `sample-${index}`,
    timestamp: new Date(origin + index * 2420).toISOString(),
    service,
    level,
    message,
    metadata: {
      trace_id: (0xea1d0c43 + Math.floor(index / 6)).toString(16),
      pod: `${service}-7c84f6-${(18243 + (index % 3)).toString(36)}`,
      region: 'us-east-1',
      environment: 'production',
      version: 'v2.18.0',
    },
  };
}

export const demoLogs: LogEntry[] = samples.map((_, index) => sampleLog(index));

export const demoMetrics: MetricPoint[] = Array.from(
  { length: 289 },
  (_, i) => {
    const load = 0.6 * Math.sin(i / 8) + 0.4 * Math.cos(i / 13);
    const surge = Math.exp(-Math.pow((i - 264) / 3, 2));
    const incident = Math.max(0, i - 279) / 9;
    if (i === 288)
      return { timestamp: origin, latencyMs: 428, requestsPerSecond: 1286 };
    return {
      timestamp: origin - (288 - i) * 300000,
      latencyMs: Math.round(
        102 +
          21 * load +
          6 * Math.sin(i * 8) +
          10 * Math.cos(i) +
          117 * surge +
          294 * incident,
      ),
      requestsPerSecond: Math.round(
        980 +
          180 * load +
          92 * Math.sin(i / 2) +
          40 * Math.sin(i * 5) +
          210 * surge +
          274 * incident,
      ),
    };
  },
);
