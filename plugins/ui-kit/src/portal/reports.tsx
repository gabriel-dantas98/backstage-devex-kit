import { useEffect, useMemo, useState } from 'react';
import { EventType } from '@ag-ui/core';
import {
  identityApiRef,
  storageApiRef,
  useApi,
} from '@backstage/frontend-plugin-api';
import { catalogApiRef } from '@backstage/plugin-catalog-react';
import {
  type Report,
  type ReportSpec,
  runReport,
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

function ReportCard({
  prompt,
  pinned,
  busy,
  change,
}: {
  prompt: string;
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
        runId,
        messages: [{ id: runId, role: 'user', content: prompt }],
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
  }, [catalog, prompt, revision]);
  const name = report ? title(report.spec) : prompt;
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
      {report && (
        <>
          {total ? (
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
          ) : (
            <p>No matching components in your catalog.</p>
          )}
        </>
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
  const [preview, setPreview] = useState('');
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

  async function save(next: ReportSpec[]) {
    setError('');
    if (next.length > 6) {
      setError('Remove a report before pinning another. You can keep six.');
      return;
    }
    setBusy(true);
    try {
      await storage.set(user, next);
      setSaved(next);
      setPreview('');
    } catch {
      setError('Could not save this change. Please try again.');
    } finally {
      setBusy(false);
    }
  }
  function generate(text: string) {
    setError('');
    setPrompt(text);
    setPreview(text.trim());
  }
  return (
    <section className="home-panel home-reports" aria-label="My reports">
      <div className="home-title">
        <h2>My reports</h2>
        <span className="home-stage">AG-UI experiment</span>
      </div>
      <div className="report-body">
        <p>
          Group catalog components by owner, type or lifecycle. This local agent
          understands English and Portuguese templates.
        </p>
        <form
          onSubmit={e => {
            e.preventDefault();
            generate(prompt);
          }}
        >
          <input
            aria-label="Report request"
            maxLength={120}
            value={prompt}
            placeholder="Services in production by owner"
            onChange={e => setPrompt(e.target.value)}
          />
          <button
            className="hub-button primary"
            disabled={busy || !prompt.trim()}
            type="submit"
          >
            Generate report
          </button>
        </form>
        <div className="report-examples">
          {examples.map(example => (
            <button
              type="button"
              disabled={busy}
              key={example}
              onClick={() => generate(example)}
            >
              {example}
            </button>
          ))}
        </div>
        {error && <p role="alert">{error}</p>}
        {preview && (
          <button
            type="button"
            className="hub-link"
            onClick={() => setPreview('')}
          >
            Close preview
          </button>
        )}
        <div className="report-grid">
          {preview && (
            <ReportCard
              key={`preview:${preview}`}
              prompt={preview}
              pinned={false}
              busy={busy || !saved}
              change={spec => {
                if (saved?.some(item => title(item) === title(spec)))
                  setError('This report is already pinned.');
                else if (saved) save([spec, ...saved]);
              }}
            />
          )}
          {saved?.map(spec => (
            <ReportCard
              key={title(spec)}
              prompt={title(spec)}
              pinned
              busy={busy}
              change={() =>
                save(saved.filter(item => title(item) !== title(spec)))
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
