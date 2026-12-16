import { useMemo, useState } from 'react';
import './trace.css';

export interface TraceSpan {
  id: string;
  operation: string;
  service: string;
  status: 'ok' | 'error';
  /** Milliseconds from the trace start, including for nested spans. */
  startMs: number;
  durationMs: number;
  attributes?: Readonly<Record<string, string | number | boolean>>;
  children?: readonly TraceSpan[];
}

export interface RequestTrace {
  id: string;
  spans: readonly TraceSpan[];
}

export interface TraceWaterfallProps {
  trace?: RequestTrace;
  onViewLogs?: (span: TraceSpan) => void;
}

export const sampleTrace: RequestTrace = {
  id: 'ea1d0c44',
  spans: [
    {
      id: '3a482113',
      operation: 'POST /v1/authorize',
      service: 'payments-api',
      status: 'error',
      startMs: 0,
      durationMs: 1000,
      attributes: {
        'http.response.status_code': 504,
        'error.message': 'Upstream timeout',
        'k8s.pod.name': 'payments-api-7c84f6-e2r',
        'cloud.region': 'us-east-1',
        'service.version': 'v2.18.0',
        'deployment.environment.name': 'production',
      },
      children: [
        {
          id: '2d503a4e',
          operation: 'GET policy',
          service: 'redis',
          status: 'ok',
          startMs: 4,
          durationMs: 16,
          attributes: { 'db.system.name': 'redis', 'cache.hit': true },
        },
        {
          id: '318611f5',
          operation: 'POST /score',
          service: 'fraud-api',
          status: 'ok',
          startMs: 24,
          durationMs: 126,
          attributes: {
            'http.response.status_code': 200,
            'risk.decision': 'allow',
          },
          children: [
            {
              id: '31861274',
              operation: 'SELECT rules',
              service: 'rules-db',
              status: 'ok',
              startMs: 34,
              durationMs: 43,
              attributes: {
                'db.system.name': 'postgresql',
                'db.response.returned_rows': 12,
              },
            },
          ],
        },
        {
          id: '38705492',
          operation: 'INSERT attempt',
          service: 'ledger-db',
          status: 'ok',
          startMs: 153,
          durationMs: 41,
          attributes: {
            'db.system.name': 'postgresql',
            'db.namespace': 'ledger',
          },
        },
        {
          id: '9b2adcc0',
          operation: 'POST /charge',
          service: 'issuer',
          status: 'error',
          startMs: 199,
          durationMs: 800,
          attributes: {
            'error.type': 'timeout',
            'error.message': 'No response within 800 ms',
            'http.request.resend_count': 0,
          },
          children: [
            {
              id: '9b2adcee',
              operation: 'TLS handshake',
              service: 'issuer',
              status: 'ok',
              startMs: 207,
              durationMs: 63,
              attributes: {
                'tls.protocol.version': '1.3',
                'tls.established': true,
              },
            },
          ],
        },
      ],
    },
  ],
};

const formatMs = (ms: number) => `${Number(ms.toFixed(3))} ms`;

// Hidden descendants still determine the time scale and trace totals.
function timeline(trace: RequestTrace, folded: ReadonlySet<string>) {
  const rows: { span: TraceSpan; depth: number }[] = [];
  const ids = new Set<string>();
  let duration = 0;
  let errors = 0;
  function visit(spans: readonly TraceSpan[], depth: number, hidden: boolean) {
    for (const span of spans) {
      const end = span.startMs + span.durationMs;
      if (
        ids.has(span.id) ||
        !Number.isFinite(end) ||
        span.startMs < 0 ||
        span.durationMs < 0
      )
        return false;
      ids.add(span.id);
      duration = Math.max(duration, end);
      if (span.status === 'error') errors++;
      if (!hidden) rows.push({ span, depth });
      if (
        span.children &&
        !visit(span.children, depth + 1, hidden || folded.has(span.id))
      )
        return false;
    }
    return true;
  }
  if (!visit(trace.spans, 0, false)) return undefined;
  return { rows, duration, errors, count: ids.size };
}

function Waterfall({
  trace,
  onViewLogs,
}: TraceWaterfallProps & { trace: RequestTrace }) {
  const [selected, select] = useState<string>();
  const [folded, setFolded] = useState(new Set<string>());
  const model = useMemo(() => timeline(trace, folded), [trace, folded]);
  if (!model)
    return (
      <p role="status">
        Spans require unique IDs and valid, non-negative timings.
      </p>
    );
  const { rows, duration, count, errors } = model;
  if (!count) return <p role="status">No spans in this trace.</p>;
  const current = (rows.find(row => row.span.id === selected) ?? rows[0]).span;
  const percent = (ms: number) => `${(ms / (duration || 1)) * 100}%`;

  function toggle(span: TraceSpan) {
    const { id } = span;
    const next = new Set(folded);
    if (next.has(id)) next.delete(id);
    else {
      next.add(id);
      // Keep the selected span unless this branch is hiding it.
      const containsSelection = (child: TraceSpan): boolean =>
        child === current || Boolean(child.children?.some(containsSelection));
      if (span.children?.some(containsSelection)) select(id);
    }
    setFolded(next);
  }

  return (
    <section className="dx-trace" aria-label={`Trace ${trace.id}`}>
      <div className="dx-trace-head">
        <strong>
          Trace <code>{trace.id}</code>
        </strong>
        <span>{formatMs(duration)}</span>
        <span>
          {count} {count === 1 ? 'span' : 'spans'}
        </span>
        <span data-outcome={errors ? 'error' : 'ok'}>
          {errors} {errors === 1 ? 'error' : 'errors'}
        </span>
      </div>
      <div className="dx-trace-axis" aria-hidden="true">
        <span>Service / Operation</span>
        <div>
          {[0, 1, 2, 3, 4].map(i => (
            <span key={i}>{formatMs(duration * (i / 4))}</span>
          ))}
        </div>
        <span>Duration</span>
      </div>
      {rows.map(({ span, depth }) => (
        <div
          className="dx-trace-row"
          key={span.id}
          data-current={span === current}
        >
          {span.children?.length ? (
            <button
              type="button"
              className="dx-trace-toggle"
              style={{ left: 10 + 14 * Math.min(depth, 4) }}
              aria-label={`${folded.has(span.id) ? 'Expand' : 'Collapse'} ${
                span.operation
              }`}
              aria-expanded={!folded.has(span.id)}
              onClick={() => toggle(span)}
            >
              <svg
                aria-hidden="true"
                width="16"
                height="16"
                viewBox="0 0 16 16"
              >
                <path
                  d="M5 3l5 5-5 5"
                  stroke="currentColor"
                  strokeWidth="1.5"
                  fill="none"
                />
              </svg>
            </button>
          ) : (
            <span
              className="dx-trace-leaf"
              style={{ left: 10 + 14 * Math.min(depth, 4) }}
            />
          )}
          <button
            type="button"
            className="dx-trace-select"
            aria-pressed={span === current}
            aria-label={`${span.service} ${span.operation}, ${
              span.status
            }, starts at ${formatMs(span.startMs)}, duration ${formatMs(
              span.durationMs,
            )}`}
            onClick={() => select(span.id)}
          >
            <span
              className="dx-trace-name"
              style={{ paddingInlineStart: 38 + 14 * Math.min(depth, 4) }}
            >
              <strong>{span.service}</strong>
              <code title={span.operation}>{span.operation}</code>
            </span>
            <span className="dx-trace-track" aria-hidden="true">
              <span
                data-outcome={span.status}
                style={{
                  left:
                    duration > 0 && span.startMs === duration
                      ? 'calc(100% - 3px)'
                      : percent(span.startMs),
                  width: percent(span.durationMs),
                }}
              />
            </span>
            <span className="dx-trace-duration" data-outcome={span.status}>
              {span.status === 'error' && <b aria-hidden="true">!</b>}
              {formatMs(span.durationMs)}
            </span>
          </button>
        </div>
      ))}
      <div className="dx-trace-detail" aria-live="polite">
        <div className="dx-trace-head">
          <strong>{current.operation}</strong>
          <span data-outcome={current.status}>
            {current.status === 'error' ? 'Error' : 'OK'}
          </span>
          {onViewLogs && (
            <button type="button" onClick={() => onViewLogs(current)}>
              View logs
            </button>
          )}
        </div>
        <dl>
          <div>
            <dt>Service</dt>
            <dd>{current.service}</dd>
          </div>
          <div>
            <dt>Span ID</dt>
            <dd>{current.id}</dd>
          </div>
          <div>
            <dt>Start</dt>
            <dd>+{formatMs(current.startMs)}</dd>
          </div>
          <div>
            <dt>Duration</dt>
            <dd>{formatMs(current.durationMs)}</dd>
          </div>
        </dl>
        {Object.entries(current.attributes ?? {}).map(([name, value]) => (
          <div key={name} className="dx-trace-attribute">
            <code>{name}</code>
            <code>{String(value)}</code>
          </div>
        ))}
      </div>
    </section>
  );
}

export const TraceWaterfall = ({
  trace = sampleTrace,
  onViewLogs,
}: TraceWaterfallProps) => (
  <Waterfall key={trace.id} trace={trace} onViewLogs={onViewLogs} />
);
