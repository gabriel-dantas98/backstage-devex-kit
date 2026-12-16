import { useEffect, useState, type ReactNode } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  discoveryApiRef,
  fetchApiRef,
  useApi,
} from '@backstage/frontend-plugin-api';
import {
  HUB_PLUGIN_ID,
  type ConnectedService,
  type Source,
  type SourceData,
  type Application,
  type Workload,
} from '@devex-kit/backstage-plugin-ui-kit-common';
import {
  PlatformIcon,
  MetricsChart,
  MarkdownView,
  PullRequestPreview,
  LogViewer,
  TraceWaterfall,
} from '@devex-kit/backstage-plugin-ui-kit-react';
import './connected.css';

type Result<T> =
  | { path: string; state: 'ready'; data: T; fetched: Date }
  | { path: string; state: 'error'; status?: number };
function useRead<T>(path: string) {
  const discovery = useApi(discoveryApiRef);
  const client = useApi(fetchApiRef);
  const [result, setResult] = useState<Result<T>>();
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    const read = async () => {
      const base = await discovery.getBaseUrl(HUB_PLUGIN_ID);
      const response = await client.fetch(`${base}/services${path}`, {
        signal: controller.signal,
        cache: 'no-store',
      });
      if (!response.ok)
        return { path, state: 'error', status: response.status } as const;
      const data: T = await response.json();
      return { path, state: 'ready', data, fetched: new Date() } as const;
    };
    read()
      .then(value => {
        if (!controller.signal.aborted) setResult(value);
      })
      .catch(() => {
        if (!controller.signal.aborted) setResult({ path, state: 'error' });
      });
    return () => controller.abort();
  }, [path, client, discovery, attempt]);
  return {
    result: result?.path === path ? result : undefined,
    refresh: () => {
      setResult(undefined);
      setAttempt(n => n + 1);
    },
  };
}

const labels: Record<Source, string> = {
  kubernetes: 'Kubernetes',
  argo: 'Argo CD',
  github: 'GitHub',
  prometheus: 'Prometheus',
  loki: 'Loki',
  tempo: 'Tempo',
};

function SourcePanel<K extends Source>({
  id,
  source,
  traceId,
  children,
}: {
  id: string;
  source: K;
  traceId?: string;
  children: (data: SourceData[K]) => ReactNode;
}) {
  const path = `/${encodeURIComponent(id)}/${source}${
    traceId ? `/${encodeURIComponent(traceId)}` : ''
  }`;
  const { result, refresh } = useRead<SourceData[K]>(path);
  return (
    <section className="hub-source" aria-label={labels[source]}>
      <div className="hub-source-line">
        <strong>{labels[source]}</strong>
        {result?.state === 'ready' && (
          <time dateTime={result.fetched.toISOString()}>
            Fetched {result.fetched.toLocaleTimeString()}
          </time>
        )}
        {result && (
          <button
            className="hub-link"
            type="button"
            onClick={refresh}
            aria-label={`Refresh ${labels[source]}`}
          >
            <PlatformIcon name="refresh" size={14} />
            Refresh
          </button>
        )}
      </div>
      {!result && <p role="status">Loading {labels[source]}…</p>}
      {result?.state === 'error' && (
        <p className="hub-read-error" role="alert">
          {result.status === 404 && source === 'tempo'
            ? 'Trace unavailable. Reopen a recent request from Logs.'
            : `${labels[source]} unavailable. Check access and source configuration.`}
        </p>
      )}
      {result?.state === 'ready' && children(result.data)}
    </section>
  );
}

function Deployment({ data }: { data: Workload }) {
  return (
    <div className="hub-side">
      <h2>
        <PlatformIcon name="box" />
        {data.name}
      </h2>
      <dl>
        <dt>Namespace</dt>
        <dd>{data.namespace}</dd>
        <dt>Replicas</dt>
        <dd>
          {data.ready} / {data.desired} ready
        </dd>
        <dt>Updated</dt>
        <dd>{data.updated}</dd>
        <dt>Images</dt>
        <dd>
          {data.images.map((image, i) => (
            <code key={i}>{image}</code>
          ))}
        </dd>
      </dl>
    </div>
  );
}

function GitOps({ data }: { data: Application }) {
  return (
    <div className="hub-side">
      <h2>
        <PlatformIcon name="deploy" />
        {data.name}
      </h2>
      <dl>
        <dt>Sync</dt>
        <dd>{data.sync}</dd>
        <dt>Health</dt>
        <dd>{data.health}</dd>
        <dt>Revision</dt>
        <dd>
          <code>{data.revision}</code>
        </dd>
      </dl>
    </div>
  );
}

export function EntitySources({ id }: { id: string }) {
  const { result, refresh } = useRead<ConnectedService[]>('');
  if (!result) return <p role="status">Loading service connections…</p>;
  if (result.state === 'error')
    return (
      <p role="alert">
        Service directory unavailable.{' '}
        <button className="hub-link" onClick={refresh}>
          Retry
        </button>
      </p>
    );
  const service = result.data.find(item => item.id === id);
  return service ? (
    <ConnectedView service={service} embedded />
  ) : (
    <p className="hub-sub">No connected sources available for this entity.</p>
  );
}

function ConnectedView({
  service,
  embedded,
}: {
  service: ConnectedService;
  embedded?: boolean;
}) {
  const { id, sources } = service;
  const [params, update] = useSearchParams();
  const requestedTrace = params.get('trace');
  const traceId =
    requestedTrace && /^[a-f0-9]{32}$/i.test(requestedTrace)
      ? requestedTrace
      : undefined;
  const tabs = [
    { key: 'overview', label: 'Overview' },
    ...(sources.includes('github')
      ? [{ key: 'changes', label: 'Pull request' }]
      : []),
    ...(sources.includes('loki') ? [{ key: 'logs', label: 'Logs' }] : []),
    ...(sources.includes('tempo') && traceId
      ? [{ key: 'trace', label: 'Trace' }]
      : []),
  ];
  const current =
    tabs.find(tab => tab.key === params.get('view'))?.key ?? 'overview';
  function open(view: string, trace?: string) {
    const next = new URLSearchParams(params);
    if (!embedded) next.set('service', id);
    next.set('view', view);
    if (trace) next.set('trace', trace);
    else next.delete('trace');
    update(next);
  }
  const delivery = sources.includes('kubernetes') || sources.includes('argo');
  const metrics = sources.includes('prometheus');
  return (
    <>
      <div className="hub-heading">
        <div className="hub-mark">
          <PlatformIcon name="server" size={24} />
        </div>
        <div>
          {embedded ? <h2>{service.name}</h2> : <h1>{service.name}</h1>}
          <div className="hub-info">
            <PlatformIcon name="users" size={14} />
            {service.owner}
            <span>·</span>
            <PlatformIcon name="globe" size={14} />
            {service.environment}
          </div>
        </div>
      </div>
      <nav className="hub-tabs" aria-label="Service views">
        {tabs.map(tab => (
          <button
            type="button"
            key={tab.key}
            onClick={() => open(tab.key, traceId ?? undefined)}
            aria-current={current === tab.key ? 'page' : undefined}
          >
            {tab.label}
          </button>
        ))}
      </nav>
      {current === 'overview' && (
        <>
          <div
            className={metrics && delivery ? 'hub-split' : 'hub-connected-grid'}
          >
            {metrics && (
              <SourcePanel id={id} source="prometheus">
                {points => <MetricsChart points={points} />}
              </SourcePanel>
            )}
            {delivery && (
              <div
                className={
                  metrics ? 'hub-connected-stack' : 'hub-connected-grid'
                }
              >
                {sources.includes('kubernetes') && (
                  <SourcePanel id={id} source="kubernetes">
                    {data => <Deployment data={data} />}
                  </SourcePanel>
                )}
                {sources.includes('argo') && (
                  <SourcePanel id={id} source="argo">
                    {data => <GitOps data={data} />}
                  </SourcePanel>
                )}
              </div>
            )}
          </div>
          <div className="hub-connected-grid">
            {sources.includes('github') && (
              <button
                type="button"
                className="hub-action"
                onClick={() => open('changes')}
              >
                <PlatformIcon name="pull-request" />
                <span>
                  Review pull request<small>GitHub · changed files</small>
                </span>
                <PlatformIcon name="chevron-right" />
              </button>
            )}
            {sources.includes('loki') && (
              <button
                type="button"
                className="hub-action"
                onClick={() => open('logs')}
              >
                <PlatformIcon name="logs" />
                <span>
                  Inspect logs
                  <small>
                    Loki
                    {sources.includes('tempo')
                      ? ' · OpenTelemetry traces via Tempo'
                      : ''}
                  </small>
                </span>
                <PlatformIcon name="chevron-right" />
              </button>
            )}
          </div>
        </>
      )}
      {current === 'changes' && (
        <SourcePanel id={id} source="github">
          {pr =>
            pr ? (
              <>
                {pr.partial && (
                  <p className="hub-alert">
                    Partial preview. Some files or patches are omitted.
                  </p>
                )}
                <PullRequestPreview
                  pullRequest={pr}
                  renderDescription={markdown => (
                    <MarkdownView markdown={markdown} allowImages={false} />
                  )}
                />
              </>
            ) : (
              <p>No open pull requests.</p>
            )
          }
        </SourcePanel>
      )}
      {current === 'logs' && (
        <SourcePanel id={id} source="loki">
          {entries => (
            <LogViewer
              entries={entries}
              title="Last hour · up to 200 entries"
              snapshot
              onTrace={
                sources.includes('tempo')
                  ? value => open('trace', value)
                  : undefined
              }
            />
          )}
        </SourcePanel>
      )}
      {current === 'trace' && traceId && (
        <SourcePanel id={id} source="tempo" traceId={traceId}>
          {trace => (
            <TraceWaterfall
              trace={trace}
              onViewLogs={() => open('logs', traceId)}
            />
          )}
        </SourcePanel>
      )}
    </>
  );
}

export function ServiceDirectory({ children }: { children: ReactNode }) {
  const { result, refresh } = useRead<ConnectedService[]>('');
  const [params, update] = useSearchParams();
  const id = params.get('service');
  const services = result?.state === 'ready' ? result.data : [];
  const selected = services.find(service => service.id === id);
  // An explicit connected URL never substitutes demo data, even during loading.
  return (
    <>
      {services.length > 0 && (
        <div className="hub-switcher">
          <label>
            Service
            <select
              value={id ?? ''}
              onChange={e =>
                update(e.target.value ? { service: e.target.value } : {})
              }
            >
              <option value="">payments-api · Demo</option>
              {id && !selected && (
                <option value={id} disabled>
                  Unavailable
                </option>
              )}
              {services.map(s => (
                <option key={s.id} value={s.id}>
                  {s.name} · {s.environment}
                </option>
              ))}
            </select>
          </label>
          {selected && (
            <span>
              <PlatformIcon name="eye" size={15} /> Connected · Read only
            </span>
          )}
        </div>
      )}
      {result?.state === 'error' && (
        <div className="hub-context" role="status">
          Connected services unavailable.{' '}
          <button className="hub-link" onClick={refresh} type="button">
            Retry
          </button>
        </div>
      )}
      {id && !result && <p role="status">Loading services…</p>}
      {id && result?.state === 'ready' && !selected && (
        <p role="alert">Service unavailable or access denied.</p>
      )}
      {id && result && !selected && (
        <button type="button" className="hub-link" onClick={() => update({})}>
          Open demo
        </button>
      )}
      {selected && <ConnectedView key={selected.id} service={selected} />}
      {!id && children}
    </>
  );
}
