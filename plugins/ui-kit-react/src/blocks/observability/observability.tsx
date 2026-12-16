import { useEffect, useId, useMemo, useRef, useState } from 'react';
import {
  Area,
  CartesianGrid,
  ComposedChart,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  demoLogs,
  demoMetrics,
  logs,
  metricWindow,
  sampleLog,
  type LogEntry,
  type LogLevel,
  type MetricPoint,
} from './model';
import './observability.css';

export {
  demoLogs,
  demoMetrics,
  type LogEntry,
  type LogLevel,
  type MetricPoint,
};

export interface LogViewerProps {
  /** Append records in chronological order. Omit for the local simulation. */
  entries?: readonly LogEntry[];
  /** A fixed query result. Hide live controls when the caller refreshes manually. */
  snapshot?: boolean;
  title?: string;
  /** Link a selected record's metadata.trace_id to the application's trace viewer. */
  onTrace?: (id: string) => void;
}

const clock = (timestamp: string) => {
  const date = new Date(timestamp);
  return Number.isNaN(date.getTime())
    ? timestamp
    : date.toISOString().slice(11, 23);
};

function CopyButton({ entry }: { entry: LogEntry }) {
  const [label, setLabel] = useState('Copy JSON');
  useEffect(() => {
    if (label === 'Copy JSON') return undefined;
    const timer = window.setTimeout(() => setLabel('Copy JSON'), 2000);
    return () => window.clearTimeout(timer);
  }, [label]);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(JSON.stringify(entry, null, 2));
      setLabel('Copied');
    } catch {
      setLabel('Clipboard unavailable');
    }
  };
  return (
    <button
      type="button"
      className="dk-log-copy"
      aria-live="polite"
      onClick={() => {
        void copy();
      }}
    >
      {label}
    </button>
  );
}

export function LogViewer(props: LogViewerProps) {
  return (
    <LogStream
      key={
        props.entries === undefined ? 'demo' : String(props.snapshot ?? false)
      }
      {...props}
    />
  );
}

function LogStream({
  entries,
  title = 'Service logs',
  snapshot = false,
  onTrace,
}: LogViewerProps) {
  const [sample, setSample] = useState(demoLogs);
  const sequence = useRef(demoLogs.length);
  const source = entries ?? sample;
  const [paused, setPaused] = useState<readonly LogEntry[] | undefined>(
    entries === undefined ? demoLogs : undefined,
  );
  const [query, setQuery] = useState('');
  const [level, setLevel] = useState<LogLevel | null>(null);
  const [expanded, setExpanded] = useState<string>();
  const body = useRef<HTMLDivElement>(null);
  const selected = useRef<HTMLDivElement>(null);
  const fixed = snapshot && entries !== undefined;
  const active = !fixed && paused === undefined;
  const displayed = paused ?? source;
  const matches = useMemo(
    () => logs.search(displayed, query),
    [displayed, query],
  );
  const rows = useMemo(() => logs.filter(matches, level), [matches, level]);
  const { facets } = logs.summarize(matches);

  useEffect(() => {
    if (!active || entries !== undefined) return undefined;
    const timer = window.setInterval(() => {
      const next = sampleLog(sequence.current++);
      setSample(current => [...current.slice(-199), next]);
    }, 2400);
    return () => window.clearInterval(timer);
  }, [active, entries]);
  useEffect(() => {
    if (active && body.current)
      body.current.scrollTop = body.current.scrollHeight;
  }, [active, rows]);
  useEffect(() => {
    if (!body.current || !selected.current) return;
    const box = body.current.getBoundingClientRect();
    const row = selected.current.getBoundingClientRect();
    // Reveal details without scrolling the surrounding dashboard.
    if (row.bottom > box.bottom) {
      body.current.scrollTop += Math.min(
        row.bottom - box.bottom,
        row.top - box.top,
      );
    }
  }, [expanded]);

  return (
    <section className="dk-logs" aria-label={title}>
      <header className="dk-obs-head">
        <h3>{title}</h3>
        {entries === undefined && <span>Demo</span>}
        {!fixed && (
          <button
            type="button"
            className="dk-log-tail"
            onClick={() => {
              setPaused(active ? [...source] : undefined);
              setExpanded(undefined);
            }}
          >
            <svg
              viewBox="0 0 16 16"
              width="14"
              height="14"
              fill="currentColor"
              aria-hidden="true"
            >
              <path
                d={active ? 'M3 2h4v12H3zm6 0h4v12H9z' : 'M3 1l11 7L3 15z'}
              />
            </svg>
            {active ? 'Pause tail' : 'Start tail'}
          </button>
        )}
      </header>
      <div className="dk-log-tools">
        <label>
          <svg
            width="16"
            height="16"
            viewBox="0 0 16 16"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.5"
            aria-hidden="true"
          >
            <circle cx="6.5" cy="6.5" r="4.75" />
            <path d="M10 10l4 4" />
          </svg>
          <input
            type="search"
            aria-label="Search logs"
            placeholder="Search logs or traces…"
            value={query}
            onChange={e => setQuery(e.target.value)}
          />
        </label>
        <select
          aria-label="Log level"
          value={level ?? ''}
          onChange={e =>
            setLevel(facets.find(f => f.key === e.target.value)?.key ?? null)
          }
        >
          <option value="">All levels ({matches.length})</option>
          {facets.map(f => (
            <option key={f.key} value={f.key}>
              {f.label} ({f.count})
            </option>
          ))}
        </select>
      </div>
      <div className="dk-log-body" ref={body}>
        {rows.length === 0 && (
          <div className="dk-log-empty">
            {displayed.length === 0
              ? 'No log entries yet'
              : 'No matching entries'}
            {(query || level) && (
              <button
                type="button"
                onClick={() => {
                  setLevel(null);
                  setQuery('');
                }}
              >
                Clear filters
              </button>
            )}
          </div>
        )}
        {rows.map(entry => {
          const open = entry.id === expanded;
          const traceId = entry.metadata?.trace_id;
          return (
            <div
              key={entry.id}
              ref={open ? selected : undefined}
              className="dk-log-entry"
              data-level={entry.level}
            >
              <button
                type="button"
                className="dk-log-row"
                aria-expanded={open}
                onClick={() => {
                  if (active) setPaused([...source]);
                  setExpanded(open ? undefined : entry.id);
                }}
              >
                <svg
                  width="12"
                  height="12"
                  viewBox="0 0 12 12"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.5"
                  aria-hidden="true"
                >
                  <path d="M4 2l4 4-4 4" />
                </svg>
                <time dateTime={entry.timestamp}>{clock(entry.timestamp)}</time>
                <strong>{entry.level}</strong>
                <span>{entry.service}</span>
                <span>{entry.message}</span>
              </button>
              {open && (
                <div className="dk-log-detail">
                  <dl>
                    {Object.entries({
                      timestamp: entry.timestamp,
                      ...entry.metadata,
                    }).map(([key, value]) => (
                      <div key={key}>
                        <dt>{key}</dt>
                        <dd>{String(value)}</dd>
                      </div>
                    ))}
                  </dl>
                  <div className="dk-log-actions">
                    {onTrace && typeof traceId === 'string' && traceId && (
                      <button
                        type="button"
                        className="dk-log-trace"
                        onClick={() => onTrace(traceId)}
                      >
                        Open trace
                      </button>
                    )}
                    <CopyButton entry={entry} />
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
      <footer>
        {fixed ? (
          <span>Snapshot</span>
        ) : (
          <span data-active={active}>{active ? 'Following' : 'Paused'}</span>
        )}
        <span>
          {rows.length} {rows.length === 1 ? 'entry' : 'entries'} · UTC
        </span>
      </footer>
    </section>
  );
}

export interface MetricsChartProps {
  points?: readonly MetricPoint[];
  title?: string;
  initialRange?: 1 | 6 | 24;
}

const hourMinute = (timestamp: number) =>
  new Date(timestamp).toISOString().slice(11, 16);
const numberFormat = new Intl.NumberFormat('en-US', {
  maximumFractionDigits: 2,
});

const series = [
  {
    key: 'latencyMs',
    name: 'p95 latency',
    unit: 'ms',
    color: 'var(--obs-latency)',
  },
  {
    key: 'requestsPerSecond',
    name: 'Traffic',
    unit: 'req/s',
    color: 'var(--obs-traffic)',
  },
] as const;

export function MetricsChart({
  points = demoMetrics,
  title = 'Request performance',
  initialRange = 6,
}: MetricsChartProps) {
  const [hours, setHours] = useState(initialRange);
  const [hidden, setHidden] = useState<keyof MetricPoint>();
  const id = useId().replace(/:/g, '');
  const windowed = useMemo(() => metricWindow(points, hours), [points, hours]);
  const last = windowed[windowed.length - 1];
  const tickStride = Math.max(1, Math.ceil((windowed.length - 1) / 6));
  const tick = { fill: 'var(--obs-muted)', fontSize: 11 };
  return (
    <section className="dk-metrics" aria-label={title}>
      <header className="dk-obs-head">
        <h3>{title}</h3>
        {points === demoMetrics && <span>Demo</span>}
        <div className="dk-metrics-range" role="group" aria-label="Time window">
          {([1, 6, 24] as const).map(n => (
            <button
              key={n}
              type="button"
              aria-pressed={n === hours}
              onClick={() => setHours(n)}
            >
              {n}h
            </button>
          ))}
        </div>
      </header>
      {!last ? (
        <p>No measurements available</p>
      ) : (
        <>
          <div
            className="dk-metrics-legend"
            role="group"
            aria-label="Visible series"
          >
            {series.map(({ key, name, unit, color }) => (
              <button
                type="button"
                key={key}
                style={{ '--series-color': color } as React.CSSProperties}
                aria-pressed={hidden !== key}
                onClick={() =>
                  setHidden(current => (current === key ? undefined : key))
                }
              >
                <span>{name}</span>
                <strong>{numberFormat.format(last[key])}</strong>
                {unit}
              </button>
            ))}
            <time>{hourMinute(last.timestamp)} UTC</time>
          </div>
          <div className="dk-metrics-plot">
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart
                data={windowed}
                margin={{ top: 8, right: 2, bottom: 0, left: 0 }}
              >
                <defs>
                  <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
                    <stop
                      offset="0%"
                      stopColor="var(--obs-latency)"
                      stopOpacity=".25"
                    />
                    <stop
                      offset="100%"
                      stopColor="var(--obs-latency)"
                      stopOpacity=".015"
                    />
                  </linearGradient>
                </defs>
                <CartesianGrid
                  yAxisId={hidden === 'latencyMs' ? 'traffic' : 'latency'}
                  vertical={false}
                  stroke="var(--bui-border-1)"
                  strokeDasharray="4 4"
                />
                <XAxis
                  dataKey="timestamp"
                  type="number"
                  domain={['dataMin', 'dataMax']}
                  ticks={windowed
                    .filter(
                      (point, i) => i % tickStride === 0 || point === last,
                    )
                    .map(point => point.timestamp)}
                  tickFormatter={hourMinute}
                  tick={tick}
                  minTickGap={24}
                  tickLine={false}
                  axisLine={false}
                  tickMargin={9}
                />
                <YAxis
                  yAxisId="latency"
                  hide={hidden === 'latencyMs'}
                  stroke="var(--obs-latency)"
                  tick={{ ...tick, fill: 'var(--obs-latency)' }}
                  tickLine={false}
                  axisLine={false}
                  width={40}
                />
                <YAxis
                  yAxisId="traffic"
                  hide={hidden === 'requestsPerSecond'}
                  orientation="right"
                  tick={{ ...tick, fill: 'var(--obs-traffic)' }}
                  tickLine={false}
                  axisLine={false}
                  width={44}
                />
                <Tooltip
                  isAnimationActive={false}
                  cursor={{
                    stroke: 'var(--obs-muted)',
                    strokeDasharray: '3 3',
                  }}
                  labelFormatter={label => `${hourMinute(Number(label))} UTC`}
                  contentStyle={{
                    background: 'var(--bui-bg-neutral-1)',
                    border: '1px solid var(--bui-border-1)',
                    borderRadius: 8,
                    fontSize: 13,
                  }}
                />
                <Area
                  hide={hidden === 'latencyMs'}
                  dataKey="latencyMs"
                  name="p95 latency"
                  unit=" ms"
                  yAxisId="latency"
                  stroke="var(--obs-latency)"
                  strokeWidth={2}
                  fill={`url(#${id})`}
                  dot={windowed.length === 1}
                  isAnimationActive={false}
                />
                <Line
                  hide={hidden === 'requestsPerSecond'}
                  dataKey="requestsPerSecond"
                  name="Traffic"
                  unit=" req/s"
                  yAxisId="traffic"
                  stroke="var(--obs-traffic)"
                  strokeWidth={2}
                  dot={windowed.length === 1}
                  isAnimationActive={false}
                />
              </ComposedChart>
            </ResponsiveContainer>
          </div>
          <details className="dk-metrics-table">
            <summary>View data ({windowed.length})</summary>
            <div>
              <table aria-label={title}>
                <thead>
                  <tr>
                    <th scope="col">Time (UTC)</th>
                    <th scope="col">p95 (ms)</th>
                    <th scope="col">Traffic (req/s)</th>
                  </tr>
                </thead>
                <tbody>
                  {windowed.map(point => (
                    <tr key={point.timestamp}>
                      <th scope="row">
                        {new Date(point.timestamp)
                          .toISOString()
                          .slice(0, 16)
                          .replace('T', ' ')}
                      </th>
                      <td>{point.latencyMs}</td>
                      <td>{point.requestsPerSecond}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </details>
        </>
      )}
    </section>
  );
}
