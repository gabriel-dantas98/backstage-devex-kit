import type { Config } from '@backstage/config';
import type {
  LogEntry,
  MetricPoint,
  RequestTrace,
  TraceSpan,
} from '@devex-kit/backstage-plugin-ui-kit-common';
import type { ReadJson } from './http';

type JsonObject = Record<string, unknown>;

function requireData(condition: unknown): asserts condition {
  if (!condition) throw new Error('Invalid telemetry response');
}

function object(value: unknown): JsonObject {
  requireData(value && typeof value === 'object' && !Array.isArray(value));
  return value as JsonObject;
}

function list(value: unknown, limit: number): unknown[] {
  requireData(Array.isArray(value) && value.length <= limit);
  return value;
}

function result(response: unknown, type: 'matrix' | 'streams') {
  const body = object(response);
  requireData(body.status === 'success');
  const data = object(body.data);
  requireData(data.resultType === type);
  return list(data.result, type === 'matrix' ? 1 : 200);
}

/** Each expression must aggregate across instances before reaching the panel. */
export async function metrics(
  read: ReadJson,
  config: Config,
  now: number,
): Promise<MetricPoint[]> {
  const end = Math.floor(now / 1000);
  const range = { start: String(end - 86400), end: String(end), step: '300' };
  const series = async (query: string) => {
    const response = await read('/api/v1/query_range', { query, ...range });
    const [row] = result(response, 'matrix');
    const points = new Map<number, number>();
    if (row === undefined) return points;
    for (const value of list(object(row).values, 289)) {
      const [time, sample] = list(value, 2);
      requireData(typeof time === 'number' && Number.isFinite(time));
      requireData(typeof sample === 'string' && sample.trim() !== '');
      // A sparse or NaN observation must not appear as zero traffic.
      const n = Number(sample);
      if (Number.isFinite(n) && n >= 0) points.set(time * 1000, n);
    }
    return points;
  };
  const [latency, traffic] = await Promise.all([
    series(config.getString('latencyQuery')),
    series(config.getString('trafficQuery')),
  ]);
  const points: MetricPoint[] = [];
  for (const [timestamp, latencyMs] of latency) {
    const requestsPerSecond = traffic.get(timestamp);
    if (requestsPerSecond !== undefined) {
      points.push({ timestamp, latencyMs, requestsPerSecond });
    }
  }
  return points.sort((a, b) => a.timestamp - b.timestamp);
}

// Drop suspect free text wholesale. Providers should also redact before ingestion.
function text(value: unknown, fallback: string): string {
  if (typeof value !== 'string' || !value) return fallback;
  const snippet = value.slice(0, 2048);
  if (
    /\b(?:bearer|basic)\s+\S|(?:authorization|cookie|secret|passwd|password|token|api[._-]?key)["']?\s*[:=]|:\/\/[^/\s]+@/i.test(
      snippet,
    )
  )
    return '[redacted]';
  return snippet;
}

const isTraceId = (id: unknown): id is string =>
  typeof id === 'string' && /^[0-9a-f]{32}$/i.test(id) && !/^0+$/.test(id);

function logLevel(value: unknown): LogEntry['level'] {
  if (typeof value !== 'string') return 'info';
  switch (value.toLowerCase()) {
    case 'critical':
    case 'fatal':
    case 'error':
      return 'error';
    case 'warning':
    case 'warn':
      return 'warn';
    case 'debug':
    case 'trace':
      return 'debug';
    default:
      return 'info';
  }
}

function logFields(line: string): JsonObject {
  if (line.trimStart().startsWith('{')) {
    try {
      return object(JSON.parse(line));
    } catch {
      // Never echo partial JSON, which may include arbitrary fields.
      return {};
    }
  }
  return { message: line };
}

function nanos(value: unknown) {
  requireData(typeof value === 'string' && /^\d{1,20}$/.test(value));
  return BigInt(value);
}

/** Loki streams are grouped by label set. Merge them before showing a timeline. */
export async function logs(
  read: ReadJson,
  config: Config,
  now: number,
): Promise<LogEntry[]> {
  const response = await read('/loki/api/v1/query_range', {
    query: config.getString('query'),
    direction: 'backward',
    start: String(BigInt(now - 3600000) * 1000000n),
    end: String(BigInt(now) * 1000000n),
    limit: '200',
  });
  const fallback = config.getOptionalString('service') ?? 'unknown';
  const entries: { at: bigint; entry: LogEntry }[] = [];
  for (const stream of result(response, 'streams')) {
    const row = object(stream);
    const labels = object(row.stream);
    for (const record of list(row.values, 200 - entries.length)) {
      const [stamp, line, extra] = list(record, 3);
      requireData(typeof line === 'string');
      const at = nanos(stamp);
      const fields = logFields(line);
      const meta = object(extra ?? {});
      // Prefer collector-provided metadata to fields parsed from a log line.
      const traceId =
        meta.trace_id ??
        meta.traceId ??
        labels.trace_id ??
        labels.traceId ??
        fields.trace_id ??
        fields.traceId;
      const metadata: NonNullable<LogEntry['metadata']> = {};
      if (isTraceId(traceId)) metadata.trace_id = traceId.toLowerCase();
      for (const key of ['pod', 'namespace', 'container', 'cluster']) {
        if (typeof labels[key] === 'string')
          metadata[key] = text(labels[key], '');
      }
      entries.push({
        at,
        entry: {
          id: `${at}-${entries.length}`,
          timestamp: new Date(Number(at / 1000000n)).toISOString(),
          service: text(
            labels.service_name ?? labels.service ?? fields.service,
            fallback,
          ),
          level: logLevel(
            meta.severity_text ??
              fields.level ??
              fields.severity_text ??
              fields.severityText ??
              labels.level ??
              labels.detected_level,
          ),
          message: text(
            fields.message ?? fields.msg ?? fields.body,
            '[no log message]',
          ),
          metadata,
        },
      });
    }
  }
  return entries.sort((a, b) => Number(a.at - b.at)).map(row => row.entry);
}

// Tempo can return protobuf JSON (base64-encoded bytes) or OTLP JSON (hex).
function hexId(value: unknown, bytes: 8 | 16) {
  requireData(typeof value === 'string');
  if (value.length === bytes * 2 && /^[a-f0-9]+$/i.test(value))
    return value.toLowerCase();
  const buffer = Buffer.from(value, 'base64');
  requireData(buffer.length === bytes && buffer.toString('base64') === value);
  return buffer.toString('hex');
}

const allowedAttributes = new Set([
  'service.name',
  'service.version',
  'deployment.environment.name',
  'cloud.region',
  'k8s.pod.name',
  'http.status_code',
  'http.response.status_code',
  'http.request.method',
  'http.route',
  'db.system.name',
  'db.system',
  'rpc.system',
  'error.type',
]);

function attributes(raw: unknown) {
  const selected: Record<string, string | number | boolean> = {};
  for (const field of list(raw ?? [], 256)) {
    const { key, value } = object(field);
    if (typeof key !== 'string' || !allowedAttributes.has(key)) continue;
    const wrapped = object(value);
    const v =
      wrapped.stringValue ??
      wrapped.intValue ??
      wrapped.boolValue ??
      wrapped.doubleValue;
    if (typeof v === 'string') selected[key] = text(v, '');
    else if (typeof v === 'number' || typeof v === 'boolean') selected[key] = v;
  }
  return selected;
}

interface NodeSpan extends TraceSpan {
  children: NodeSpan[];
}

/** Read a trace by ID, then link spans across services, even if children arrived first. */
export async function trace(read: ReadJson, id: string): Promise<RequestTrace> {
  requireData(isTraceId(id));
  const traceId = id.toLowerCase();
  const body = object(await read(`/api/traces/${traceId}`));
  const spans = new Map<
    string,
    { parent: string; start: bigint; span: NodeSpan }
  >();
  for (const item of list(body.resourceSpans ?? body.batches, 500)) {
    const batch = object(item);
    const resource = attributes(object(batch.resource ?? {}).attributes);
    for (const part of list(
      batch.scopeSpans ?? batch.instrumentationLibrarySpans,
      500,
    )) {
      for (const raw of list(object(part).spans, 500 - spans.size)) {
        const row = object(raw);
        requireData(hexId(row.traceId, 16) === traceId);
        const key = hexId(row.spanId, 8);
        requireData(!spans.has(key) && !/^0+$/.test(key));
        const parent = row.parentSpanId ? hexId(row.parentSpanId, 8) : '';
        const start = nanos(row.startTimeUnixNano);
        const end = nanos(row.endTimeUnixNano);
        requireData(end >= start);
        const code = object(row.status ?? {}).code;
        spans.set(key, {
          parent,
          start,
          span: {
            id: key,
            service: text(resource['service.name'], 'unknown'),
            operation: text(row.name, 'unknown'),
            status: code === 2 || code === 'STATUS_CODE_ERROR' ? 'error' : 'ok',
            attributes: { ...resource, ...attributes(row.attributes) },
            startMs: 0,
            durationMs: Number(end - start) / 1e6,
            children: [],
          },
        });
      }
    }
  }
  const ordered = [...spans.values()].sort((a, b) => Number(a.start - b.start));
  const roots: TraceSpan[] = [];
  for (const { span, parent, start } of ordered) {
    // Bound recursion for serialization and rendering, including cyclic input.
    let ancestor = spans.get(parent);
    for (let depth = 0; ancestor; depth++) {
      requireData(depth < 64);
      ancestor = spans.get(ancestor.parent);
    }
    span.startMs = Number(start - ordered[0].start) / 1e6;
    (spans.get(parent)?.span.children ?? roots).push(span);
  }
  return { id: traceId, spans: roots };
}
