import { useState, type ReactNode } from 'react';
import { createStatusEngine } from '../status-filters/status-engine';
import { PlatformIcon, type PlatformIconName } from './icons';

export type ServiceStatus = 'healthy' | 'degraded' | 'offline' | 'deploying';

export interface Service {
  name: string;
  owner: string;
  version: string;
  environment: string;
  status: ServiceStatus;
  icon: PlatformIconName;
  p95: number[];
  requestsPerMinute: number;
  description: string;
}
export const demoServices: Service[] = [
  {
    name: 'payments-api',
    owner: 'Payments',
    version: 'v2.18.0',
    environment: 'production',
    status: 'degraded',
    icon: 'bolt',
    p95: [
      75, 81, 73, 74, 109, 80, 75, 120, 126, 110, 184, 159, 139, 205, 211, 240,
      214, 328, 274, 428,
    ],
    requestsPerMinute: 77160,
    description: 'Authorizes cards and routes payment retries.',
  },
  {
    name: 'edge-gateway',
    owner: 'Platform',
    version: 'v4.3.2',
    environment: 'production',
    status: 'healthy',
    icon: 'network',
    p95: [
      23, 27, 22, 22, 29, 24, 22, 17, 19, 21, 17, 16, 18, 18, 19, 15, 16, 20,
      16, 18,
    ],
    requestsPerMinute: 28750,
    description: 'Routes traffic to regional clusters.',
  },
  {
    name: 'events-worker',
    owner: 'Data',
    version: 'v1.5.6',
    environment: 'staging',
    status: 'deploying',
    icon: 'layers',
    p95: [
      86, 78, 72, 74, 82, 87, 92, 76, 74, 64, 70, 65, 76, 71, 64, 56, 52, 50,
      55, 46,
    ],
    requestsPerMinute: 2160,
    description: 'Enriches purchase events for analytics.',
  },
  {
    name: 'identity',
    owner: 'Security',
    version: 'v3.10.1',
    environment: 'production',
    status: 'healthy',
    icon: 'shield',
    p95: [
      72, 67, 81, 74, 71, 65, 67, 68, 83, 72, 68, 73, 76, 68, 60, 63, 64, 60,
      58, 62,
    ],
    requestsPerMinute: 9130,
    description: 'Validates user sessions and service identities.',
  },
  {
    name: 'orders-store',
    owner: 'Commerce',
    version: 'v7.2.1',
    environment: 'production',
    status: 'healthy',
    icon: 'database',
    p95: [
      11, 8, 9, 12, 11, 11, 18, 15, 10, 11, 9, 13, 8, 10, 12, 13, 10, 11, 11, 9,
    ],
    requestsPerMinute: 7610,
    description: 'Persists checkout state and order history.',
  },
  {
    name: 'catalog-index',
    owner: 'Search',
    version: 'v1.3.7',
    environment: 'staging',
    status: 'offline',
    icon: 'search',
    p95: [],
    requestsPerMinute: 0,
    description: 'Indexes products for storefront search.',
  },
];

const engine = createStatusEngine<Service, ServiceStatus>({
  statuses: {
    healthy: { label: 'Healthy', tone: 'success' },
    degraded: { label: 'Degraded', tone: 'warning' },
    deploying: { label: 'Deploying', tone: 'info' },
    offline: { label: 'Offline', tone: 'danger' },
  },
  statusOf: service => service.status,
  searchText: service =>
    [service.name, service.owner, service.environment, service.version].join(
      ' ',
    ),
});
export function StatusPill({ status }: { status: ServiceStatus }) {
  return (
    <span className="dxp-pill" data-health={status}>
      <span />
      {engine.statuses[status].label}
    </span>
  );
}

export function BadgeToken({ children }: { children: ReactNode }) {
  return <span className="dxp-badge">{children}</span>;
}

function Sparkline({ points }: { points: number[] }) {
  if (points.length < 2) return null;
  const low = Math.min(...points);
  const high = Math.max(...points);
  const coords = points.map((n, i) => [
    2 + (i * 96) / (points.length - 1),
    high === low ? 16 : 28 - (24 * (n - low)) / (high - low),
  ]);
  const line = coords.map(point => point.join(',')).join(' ');
  return (
    <svg
      className="dxp-trend"
      viewBox="0 0 100 32"
      role="img"
      aria-label={`p95 latency from ${low} to ${high} milliseconds`}
    >
      <polygon
        fill="currentColor"
        opacity=".09"
        points={`2,32 ${line} 98,32`}
      />
      <polyline
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinejoin="round"
        strokeLinecap="round"
        fill="none"
        points={line}
      />
    </svg>
  );
}

type SelectService = (service: Service) => void;
export function ServiceCard({
  service,
  onSelect,
}: {
  service: Service;
  onSelect?: SelectService;
}) {
  const [open, setOpen] = useState(false);
  const {
    name,
    environment,
    version,
    p95,
    status,
    owner,
    requestsPerMinute,
    description,
    icon,
  } = service;
  const latest = p95.at(-1);
  return (
    <article className="dxp-service" data-health={status}>
      <header>
        <span className="dxp-service-icon">
          <PlatformIcon name={icon} size={19} />
        </span>
        <strong>{name}</strong>
        <StatusPill status={status} />
      </header>
      <div className="dxp-owner">
        {owner} <span>·</span> {environment}
      </div>
      <div className="dxp-stats">
        <div>
          <small>Latency p95</small>
          <b>
            {latest === undefined ? '—' : latest}{' '}
            {latest !== undefined && <small>ms</small>}
          </b>
        </div>
        <Sparkline points={p95} />
        <div>
          <small>Req/min</small>
          <b>{requestsPerMinute.toLocaleString('en-US')}</b>
        </div>
      </div>
      {open && <p>{description}</p>}
      <footer>
        <span>
          <PlatformIcon name="box" size={14} />
          {version}
        </span>
        {onSelect ? (
          <button type="button" onClick={() => onSelect(service)}>
            Open <PlatformIcon name="arrow-up-right" size={14} />
          </button>
        ) : (
          <button
            type="button"
            aria-expanded={open}
            onClick={() => setOpen(v => !v)}
          >
            Details <PlatformIcon name={open ? 'minus' : 'plus'} size={14} />
          </button>
        )}
      </footer>
    </article>
  );
}

export function ServiceGrid({
  services = demoServices,
  onSelect,
}: {
  services?: readonly Service[];
  onSelect?: SelectService;
}) {
  const [state, setState] = useState<ServiceStatus | null>(null);
  const [q, setQ] = useState('');
  const results = engine.search(services, q);
  const { facets } = engine.summarize(results);
  const items = engine.filter(results, state);
  return (
    <div className="dxp-root">
      <div className="dxp-tools">
        <label className="dxp-search">
          <PlatformIcon name="search" size={16} />
          <input
            type="search"
            value={q}
            aria-label="Find service"
            placeholder="Find service, owner or version"
            onChange={e => setQ(e.target.value)}
          />
        </label>
        <select
          aria-label="Service health"
          value={state ?? ''}
          onChange={e =>
            setState(
              facets.find(item => item.key === e.target.value)?.key ?? null,
            )
          }
        >
          <option value="">All states ({results.length})</option>
          {facets.map(item => (
            <option key={item.key} value={item.key}>
              {item.label} ({item.count})
            </option>
          ))}
        </select>
      </div>
      <div className="dxp-services">
        {items.map(service => (
          <ServiceCard
            key={`${service.environment}/${service.name}`}
            service={service}
            onSelect={onSelect}
          />
        ))}
      </div>
      {!items.length && (
        <div className="dxp-empty" role="status">
          {services.length ? 'No matching services' : 'No services available'}
          {(state || q) && (
            <button
              type="button"
              onClick={() => {
                setState(null);
                setQ('');
              }}
            >
              Reset filters
            </button>
          )}
        </div>
      )}
    </div>
  );
}
