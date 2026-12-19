import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useApi } from '@backstage/frontend-plugin-api';
import { catalogApiRef } from '@backstage/plugin-catalog-react';
import { type Entity } from '@backstage/catalog-model';
import { type PlatformIconName } from '@devex-kit/backstage-plugin-ui-kit-react';
import { Entry, Page, SearchBox, Sections, useSection } from './shared';

const guides = [
  {
    name: 'payments-api',
    title: 'Payment authorization',
    owner: 'team-payments',
    summary:
      'Follow a card authorization through the gateway and investigate a failed payment.',
    steps: [
      'Check the authorization contract and confirm the request carries an idempotency key.',
      'Compare the latency spike with the last deployment in the service overview.',
      'Open the failing trace and check the ledger dependency before retrying.',
    ],
    target: '/ui-kit/service',
    action: 'Inspect service',
  },
  {
    name: 'edge-gateway',
    title: 'Gateway access',
    owner: 'team-platform',
    summary: 'Trace authenticated requests and verify the session contract.',
    steps: [
      'Find the consuming services in the gateway relationships.',
      'Review the session validation API and compare its response codes with the client logs.',
      'For repeated failures, share the request ID with the team. Never attach session tokens.',
    ],
    target: '/catalog/default/api/session-validation',
    action: 'Read API definition',
  },
  {
    name: 'backstage-devex-kit',
    title: 'Ship a new service',
    owner: 'team-platform',
    summary:
      'Generate the catalog descriptor and prepare an infrastructure request.',
    steps: [
      'Choose the workload template and enter its owning team.',
      'Download both manifests and review the lifecycle and owner.',
      'Commit the descriptor to the service repository and send the infrastructure request for review.',
    ],
    target: '/create',
    action: 'Create component',
  },
];
export function Docs() {
  const path = useLocation().pathname.split('/').filter(Boolean);
  const [query, setQuery] = useState('');
  const [owner, setOwner] = useState('');
  const guide = guides.find(g => g.name === path[3]);
  if (path.length > 1)
    return (
      <Page
        title={guide?.title ?? 'Document not found'}
        action={
          <Link className="hub-button" to="/docs">
            All docs
          </Link>
        }
      >
        {guide && (
          <article className="demo-article">
            <Link
              className="hub-link"
              to={`/catalog/default/component/${guide.name}`}
            >
              {guide.name}
            </Link>{' '}
            · {guide.owner}
            <p>{guide.summary}</p>
            <ol>
              {guide.steps.map(step => (
                <li key={step}>{step}</li>
              ))}
            </ol>
            <Link className="hub-button primary" to={guide.target}>
              {guide.action}
            </Link>
          </article>
        )}
      </Page>
    );
  const filtered = guides.filter(
    g =>
      (!owner || g.owner === owner) &&
      [g.name, g.title, g.summary, ...g.steps]
        .join(' ')
        .toLowerCase()
        .includes(query.trim().toLowerCase()),
  );
  return (
    <Page title="Docs" subtitle="Guides and runbooks for the demo catalog.">
      <div className="demo-controls">
        <SearchBox label="Search docs" value={query} onChange={setQuery} />
        <select
          aria-label="Owner"
          value={owner}
          onChange={e => setOwner(e.target.value)}
        >
          <option value="">All owners</option>
          {Array.from(new Set(guides.map(g => g.owner))).map(name => (
            <option key={name}>{name}</option>
          ))}
        </select>
      </div>
      <div className="demo-panel">
        {filtered.map(g => (
          <Entry
            key={g.name}
            to={`/docs/default/component/${g.name}`}
            title={g.title}
            description={g.summary}
            icon="book"
            meta={g.owner}
          />
        ))}
        {!filtered.length && <p role="status">No matching guides.</p>}
      </div>
    </Page>
  );
}

const tools: [string, string, string, PlatformIconName][] = [
  [
    '/ui-kit/service',
    'Developer hub',
    'Service health, deployments, logs and traces',
    'activity',
  ],
  [
    '/ui-kit/pipelines',
    'Pipelines',
    'Investigate delivery failures',
    'pipeline',
  ],
  [
    '/platform-bots',
    'Platform Bots',
    'Talk to the deployment and support bots',
    'bot',
  ],
  [
    '/ui-kit/showcase',
    'UI Showcase',
    'Browse reusable blocks and copy JSX',
    'grid',
  ],
  ['/theme-customizer', 'Theme', 'Customize the portal appearance', 'palette'],
];
function Directory({ kind }: { kind: 'Domain' | 'Group' }) {
  const api = useApi(catalogApiRef);
  const [entities, setEntities] = useState<Entity[]>();
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    let live = true;
    api.getEntities({ filter: { kind } }).then(
      res => {
        if (live) setEntities(res.items);
      },
      () => {
        if (live) setFailed(true);
      },
    );
    return () => {
      live = false;
    };
  }, [api, kind]);
  if (failed) return <p role="alert">Catalog unavailable. Try again later.</p>;
  if (!entities?.length)
    return (
      <p role="status">
        {entities ? 'No entries in the catalog.' : 'Loading catalog…'}
      </p>
    );
  return (
    <div className="demo-grid">
      {entities.map(({ metadata, spec }) => (
        <Entry
          key={metadata.name}
          title={metadata.title ?? metadata.name}
          to={`/catalog/${
            metadata.namespace ?? 'default'
          }/${kind.toLowerCase()}/${metadata.name}`}
          description={metadata.description ?? metadata.name}
          meta={String(spec?.owner ?? metadata.name)}
          icon={kind === 'Domain' ? 'globe' : 'users'}
        />
      ))}
    </div>
  );
}
export function Explore() {
  const section = useSection('domains');
  return (
    <Page
      title="Explore"
      subtitle="Find the teams, business domains and tools behind the catalog."
    >
      <Sections
        base="/explore"
        items={{ domains: 'Domains', groups: 'Groups', tools: 'Tools' }}
      />
      {section === 'tools' ? (
        <div className="demo-panel">
          {tools.map(([to, title, description, icon]) => (
            <Entry key={to} {...{ to, title, description, icon }} />
          ))}
        </div>
      ) : (
        <Directory
          key={section}
          kind={section === 'groups' ? 'Group' : 'Domain'}
        />
      )}
    </Page>
  );
}
