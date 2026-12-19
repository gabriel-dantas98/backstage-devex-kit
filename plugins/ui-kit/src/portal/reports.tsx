import { useEffect, useMemo, useState } from 'react';
import { EventType } from '@ag-ui/core';
import {
  identityApiRef,
  discoveryApiRef,
  fetchApiRef,
  storageApiRef,
  useApi,
} from '@backstage/frontend-plugin-api';
import {
  HUB_PLUGIN_ID,
  reportPlan,
} from '@devex-kit/backstage-plugin-ui-kit-common';
import { catalogApiRef } from '@backstage/plugin-catalog-react';
import {
  type Report,
  type ReportSpec,
  runReport,
  parseReport,
  savedReports,
  snapshot,
  title,
} from './reportAgent';
import './reports.css';

const examples = [
  'Services in production by owner',
  'Components by type',
  'Components by lifecycle',
];

const overview: ReportSpec[] = [
  { group: 'type', services: true, production: true, view: 'total' },
  { group: 'owner', services: true, production: false, view: 'table' },
  { group: 'lifecycle', services: false, production: false, view: 'bars' },
];
function keyOf(spec: ReportSpec) {
  return `${spec.view}-${title(spec)}`;
}

function ReportCard({
  spec,
  pinned,
  busy,
  change,
}: {
  spec: ReportSpec;
  busy: boolean;
} & (
  | { pinned: true; change: () => void }
  | { pinned: false; change: (spec: ReportSpec) => void }
)) {
  const catalog = useApi(catalogApiRef);
  const [report, setReport] = useState<Report>();
  const [error, setError] = useState('');
  const [revision, refresh] = useState(0);
  useEffect(() => {
    let active = true;
    async function read() {
      const runId = crypto.randomUUID();
      const events = runReport(catalog, {
        threadId: 'home-reports',
        state: spec,
        runId,
        messages: [{ id: runId, role: 'user', content: title(spec) }],
        context: [],
        tools: [],
      });
      let result: Report | undefined;
      for await (const event of events) {
        if (!active) return;
        switch (event.type) {
          case EventType.RUN_STARTED:
            setError('');
            setReport(undefined);
            break;
          case EventType.STATE_SNAPSHOT:
            result = snapshot.parse(event.snapshot);
            break;
          case EventType.RUN_FINISHED:
            if (!result) throw new Error('Missing report');
            setReport(result);
            break;
          case EventType.RUN_ERROR:
            setError(event.message);
            break;
          default:
            break;
        }
      }
    }
    read().catch(() => {
      if (active) setError('Could not display the report. Try again.');
    });
    return () => {
      active = false;
    };
  }, [catalog, spec, revision]);
  const name = title(spec);
  const total = report?.rows.reduce((sum, row) => sum + row.count, 0) ?? 0;
  return (
    <article aria-label={name} className="report-card">
      <div className="report-heading">
        <h3>{name}</h3>
        {pinned && (
          <button
            type="button"
            className="hub-link"
            disabled={busy}
            onClick={() => change()}
          >
            Remove
          </button>
        )}
        {!pinned && report && (
          <button
            type="button"
            className="hub-button"
            disabled={busy}
            onClick={() => change(report.spec)}
          >
            Pin to home
          </button>
        )}
      </div>
      {error && <p role="alert">{error}</p>}
      {!error && !report && <p role="status">Reading catalog…</p>}
      {report && !total && <p>No matching components in your catalog.</p>}
      {report && total > 0 && spec.view === 'total' && (
        <strong className="report-total">{total}</strong>
      )}
      {report && total > 0 && spec.view === 'table' && (
        <div className="report-table">
          <table>
            <thead>
              <tr>
                <th scope="col">{spec.group}</th>
                <th scope="col">Count</th>
              </tr>
            </thead>
            <tbody>
              {report.rows.map(row => (
                <tr key={row.value}>
                  <th scope="row">
                    {row.value.replace(/^group:default\//i, '')}
                  </th>
                  <td>{row.count}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {report && total > 0 && spec.view === 'bars' && (
        <ul>
          {report.rows.map(({ value, count }) => (
            <li key={value}>
              <span>{value.replace(/^group:default\//i, '')}</span>
              <span className="report-track" aria-hidden="true">
                <span style={{ width: `${(100 * count) / total}%` }} />
              </span>
              <strong>{count}</strong>
            </li>
          ))}
        </ul>
      )}
      <div className="report-foot">
        <span>
          {pinned ? 'Pinned' : 'Preview'}
          {report && ` · ${total} total`}
        </span>
        <button
          type="button"
          className="hub-link"
          onClick={() => refresh(n => n + 1)}
        >
          Refresh
        </button>
      </div>
    </article>
  );
}

function MyReports({ user }: { user: string }) {
  const api = useApi(storageApiRef);
  const storage = useMemo(() => api.forBucket('devex-home-reports'), [api]);
  const [saved, setSaved] = useState<ReportSpec[]>();
  const [prompt, setPrompt] = useState('');
  const [preview, setPreview] = useState<ReportSpec[]>([]);
  const discovery = useApi(discoveryApiRef);
  const client = useApi(fetchApiRef);
  const [available, setAvailable] = useState(false);
  const [remote, setRemote] = useState(false);
  const [planning, setPlanning] = useState(false);
  useEffect(() => {
    const controller = new AbortController();
    async function check() {
      const base = await discovery.getBaseUrl(HUB_PLUGIN_ID);
      const response = await client.fetch(`${base}/reports/status`, {
        signal: controller.signal,
      });
      if (
        response.ok &&
        (await response.json()).enabled === true &&
        !controller.signal.aborted
      )
        setAvailable(true);
    }
    check().catch(() => setAvailable(false));
    return () => controller.abort();
  }, [client, discovery]);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    function apply(value: ReturnType<typeof storage.snapshot>) {
      if (value.presence === 'unknown') return;
      const parsed = savedReports.safeParse(value.value ?? []);
      if (parsed.success) setSaved(parsed.data);
      else setError('Could not read saved reports.');
    }
    apply(storage.snapshot(user));
    const subscription = storage.observe$(user).subscribe(apply);
    return () => subscription.unsubscribe();
  }, [storage, user]);

  async function save(next: ReportSpec[], added?: ReportSpec) {
    setError('');
    if (next.length > 6) {
      setError('Remove a report before pinning another. You can keep six.');
      return;
    }
    setBusy(true);
    try {
      await storage.set(user, next);
      setSaved(next);
      if (added)
        setPreview(cards => cards.filter(card => keyOf(card) !== keyOf(added)));
    } catch {
      setError('Could not save this change. Please try again.');
    } finally {
      setBusy(false);
    }
  }
  async function generate(text: string, useModel = false) {
    setError('');
    setPrompt(text);
    setPreview([]);
    if (!useModel) {
      const spec = parseReport(text);
      if (spec) setPreview([spec]);
      else
        setError(
          'Try “Services in production by owner”, “Components by lifecycle” or “Components by type”.',
        );
      return;
    }
    setPlanning(true);
    try {
      const base = await discovery.getBaseUrl(HUB_PLUGIN_ID);
      const response = await client.fetch(`${base}/reports/plan`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt: text }),
      });
      if (response.status === 429) {
        setError('The free model is at its request limit. Try again later.');
        return;
      }
      if (!response.ok) throw new Error('No plan');
      const { reports } = reportPlan.parse(await response.json());
      if (!reports.length)
        setError('Ask for component counts by owner, type or lifecycle.');
      setPreview([
        ...new Map(reports.map(item => [keyOf(item), item])).values(),
      ]);
    } catch {
      setError(
        'Could not generate a report with OpenRouter. Try a local example.',
      );
    } finally {
      setPlanning(false);
    }
  }
  return (
    <section className="home-panel home-reports" aria-label="My reports">
      <div className="home-title">
        <h2>My reports</h2>
        <span className="home-stage">AG-UI experiment</span>
      </div>
      <div className="report-body">
        <div className="report-options">
          <p>
            {remote
              ? 'Only your request goes to OpenRouter and its model provider. Leave out sensitive information.'
              : 'Try an example or group components by owner, type or lifecycle.'}
          </p>
          {available ? (
            <label>
              <input
                type="checkbox"
                checked={remote}
                disabled={planning}
                onChange={event => setRemote(event.target.checked)}
              />{' '}
              Use OpenRouter Free
            </label>
          ) : (
            <span>Local templates · OpenRouter unavailable</span>
          )}
        </div>
        <form
          onSubmit={e => {
            e.preventDefault();
            generate(prompt, remote);
          }}
        >
          <input
            aria-label="Report request"
            maxLength={600}
            disabled={planning}
            value={prompt}
            placeholder={
              remote
                ? 'Count production services and show a table by team'
                : 'Services in production by owner'
            }
            onChange={e => setPrompt(e.target.value)}
          />
          <button
            className="hub-button primary"
            disabled={busy || planning || !prompt.trim()}
            type="submit"
          >
            {planning ? 'Planning…' : 'Generate report'}
          </button>
        </form>
        <div className="report-examples">
          <button
            type="button"
            disabled={planning || busy}
            onClick={() => {
              setError('');
              setPreview(overview);
            }}
          >
            Catalog overview
          </button>
          {examples.map(example => (
            <button
              type="button"
              disabled={busy || planning}
              key={example}
              onClick={() => generate(example)}
            >
              {example}
            </button>
          ))}
        </div>
        {error && <p role="alert">{error}</p>}
        {preview.length > 0 && (
          <button
            type="button"
            className="hub-link"
            onClick={() => setPreview([])}
          >
            Close preview
          </button>
        )}
        <div className="report-grid">
          {preview.map(item => (
            <ReportCard
              key={`preview:${keyOf(item)}`}
              spec={item}
              pinned={false}
              busy={busy || !saved}
              change={spec => {
                if (saved?.some(entry => keyOf(entry) === keyOf(spec)))
                  setError('This report is already pinned.');
                else if (saved) save([spec, ...saved], spec);
              }}
            />
          ))}
          {saved?.map(spec => (
            <ReportCard
              key={keyOf(spec)}
              spec={spec}
              pinned
              busy={busy}
              change={() =>
                save(saved.filter(item => keyOf(item) !== keyOf(spec)))
              }
            />
          ))}
        </div>
      </div>
    </section>
  );
}

export function Reports() {
  const identity = useApi(identityApiRef);
  const [user, setUser] = useState<string>();
  useEffect(() => {
    let active = true;
    identity.getBackstageIdentity().then(
      result => {
        if (active) setUser(result.userEntityRef);
      },
      () => {
        if (active) setUser('');
      },
    );
    return () => {
      active = false;
    };
  }, [identity]);
  if (user === undefined) return null;
  return user ? (
    <MyReports key={user} user={user} />
  ) : (
    <p role="alert">Sign in to load your reports.</p>
  );
}
