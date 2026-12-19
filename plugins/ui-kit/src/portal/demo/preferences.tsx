import { useState, useEffect, useMemo } from 'react';
import { Link } from 'react-router-dom';
import {
  coreApis,
  FeatureFlagState,
  useApi,
} from '@backstage/frontend-plugin-api';
import { Page, Sections, SearchBox, useSection } from './shared';
import { guestGroup } from './destinations';

const messages = [
  {
    id: 'build',
    title: 'Payment pipeline failed',
    detail: 'Investigate the failed run with Deploy.',
    severity: 'High',
    topic: 'Delivery',
    to: '/ui-kit/pipelines',
  },
  {
    id: 'latency',
    title: 'Latency above baseline',
    detail: 'Inspect the payments-api trace.',
    severity: 'Normal',
    topic: 'Operations',
    to: '/ui-kit/service',
  },
  {
    id: 'guide',
    title: 'New runbook available',
    detail: 'Review the gateway access guide.',
    severity: 'Low',
    topic: 'Documentation',
    to: '/docs/default/component/edge-gateway',
  },
];
function useInbox() {
  const api = useApi(coreApis.storage);
  const bucket = useMemo(() => api.forBucket('devex-demo-inbox'), [api]);
  const [read, setRead] = useState<string[]>([]);
  const [muted, setMuted] = useState<string[]>([]);
  const [error, setError] = useState(false);
  useEffect(() => {
    const watch = (key: string, apply: (value: string[]) => void) =>
      bucket.observe$(key).subscribe(({ value }) => {
        apply(
          Array.isArray(value)
            ? value.filter((v): v is string => typeof v === 'string')
            : [],
        );
      });
    const a = watch('read', setRead);
    const b = watch('muted', setMuted);
    return () => {
      a.unsubscribe();
      b.unsubscribe();
    };
  }, [bucket]);
  async function save(key: string, value: string[]) {
    setError(false);
    try {
      await bucket.set(key, value);
    } catch {
      setError(true);
    }
  }
  return { read, muted, save, error };
}

export function Notifications() {
  const { read, muted, save, error } = useInbox();
  const [filter, setFilter] = useState('Unread');
  const [severity, setSeverity] = useState('');
  const [query, setQuery] = useState('');
  const items = messages.filter(
    m =>
      !muted.includes(m.topic) &&
      (!severity || m.severity === severity) &&
      (filter === 'All' || read.includes(m.id) === (filter === 'Read')) &&
      [m.title, m.topic, m.detail]
        .join(' ')
        .toLowerCase()
        .includes(query.trim().toLowerCase()),
  );
  return (
    <Page
      title="Notifications"
      subtitle="Sample alerts for this demo. Your read status is saved in this browser."
      action={
        <Link className="hub-button" to="/settings/notifications">
          Manage topics
        </Link>
      }
    >
      <div className="demo-controls">
        <SearchBox
          label="Search notifications"
          value={query}
          onChange={setQuery}
        />
        <select
          aria-label="View"
          value={filter}
          onChange={e => setFilter(e.target.value)}
        >
          {['Unread', 'Read', 'All'].map(v => (
            <option key={v}>{v}</option>
          ))}
        </select>
        <select
          aria-label="Severity"
          value={severity}
          onChange={e => setSeverity(e.target.value)}
        >
          <option value="">All severities</option>
          {messages.map(m => (
            <option key={m.id}>{m.severity}</option>
          ))}
        </select>
      </div>
      <div className="demo-panel">
        {items.map(m => (
          <div key={m.id} className="demo-choice">
            <span>
              <small>
                {m.severity} · {m.topic}
              </small>
              <Link className="hub-link" to={m.to}>
                {m.title}
              </Link>
              <small>{m.detail}</small>
            </span>
            <button
              type="button"
              className="hub-button"
              onClick={() =>
                save(
                  'read',
                  read.includes(m.id)
                    ? read.filter(id => id !== m.id)
                    : [...read, m.id],
                )
              }
            >
              {read.includes(m.id) ? 'Mark unread' : 'Mark read'}
            </button>
          </div>
        ))}
        {!items.length && <p role="status">No notifications in this view.</p>}
      </div>
      {error && <p role="alert">Could not save read status.</p>}
    </Page>
  );
}

function Appearance() {
  const themes = useApi(coreApis.appTheme);
  const [active, setActive] = useState(themes.getActiveThemeId());
  return (
    <>
      <div className="demo-choice">
        <strong>Appearance</strong>
        <select
          aria-label="Appearance"
          value={active ?? ''}
          onChange={e => {
            const id = e.target.value || undefined;
            themes.setActiveThemeId(id);
            setActive(id);
          }}
        >
          <option value="">Auto</option>
          {themes.getInstalledThemes().map(theme => (
            <option value={theme.id} key={theme.id}>
              {theme.title}
            </option>
          ))}
        </select>
      </div>
      <div className="demo-choice">
        <span>
          <strong>Custom theme</strong>
          <small>Palette, typography, density and corners</small>
        </span>
        <Link className="hub-button" to="/theme-customizer">
          Edit theme
        </Link>
      </div>
    </>
  );
}

function Flags() {
  const flags = useApi(coreApis.featureFlags);
  const [enabled, setEnabled] = useState(flags.isActive('devex-reports'));
  return (
    <div className="demo-choice">
      <span>
        <label htmlFor="reports-toggle">
          <strong>Personal reports</strong>
        </label>
        <small>Show the report builder on Developer home.</small>
      </span>
      <input
        type="checkbox"
        id="reports-toggle"
        checked={enabled}
        onChange={e => {
          flags.save({
            states: {
              'devex-reports': e.target.checked
                ? FeatureFlagState.Active
                : FeatureFlagState.None,
            },
            merge: true,
          });
          setEnabled(e.target.checked);
        }}
      />
    </div>
  );
}

export function Settings() {
  const tab = useSection('general');
  const identity = useApi(coreApis.identity);
  const [user, setUser] = useState('');
  const { muted, save, error } = useInbox();
  useEffect(() => {
    identity.getBackstageIdentity().then(
      u => setUser(u.userEntityRef),
      () => setUser('Identity unavailable'),
    );
  }, [identity]);
  return (
    <Page title="Settings">
      <Sections
        base="/settings"
        items={{
          general: 'General',
          'auth-providers': 'Authentication Providers',
          'feature-flags': 'Feature Flags',
          notifications: 'Notifications',
        }}
      />
      <div className="demo-panel">
        {tab === 'general' && (
          <>
            <div className="demo-choice">
              <span>
                <strong>Profile</strong>
                <small>{user}</small>
              </span>
              <Link className="hub-button" to={guestGroup}>
                View team
              </Link>
            </div>
            <Appearance />
          </>
        )}
        {tab === 'auth-providers' && (
          <div className="demo-choice">
            <span>
              <strong>Guest</strong>
              <small>{user}</small>
            </span>
            <button
              type="button"
              className="hub-button"
              onClick={() => identity.signOut()}
            >
              Sign out
            </button>
          </div>
        )}
        {tab === 'feature-flags' && <Flags />}
        {tab === 'notifications' &&
          messages.map(({ topic }) => (
            <label className="demo-choice" key={topic}>
              <strong>{topic}</strong>
              <input
                type="checkbox"
                checked={!muted.includes(topic)}
                onChange={e =>
                  save(
                    'muted',
                    e.target.checked
                      ? muted.filter(t => t !== topic)
                      : [...muted, topic],
                  )
                }
              />
            </label>
          ))}
      </div>
      {error && <p role="alert">Could not save preferences.</p>}
    </Page>
  );
}
