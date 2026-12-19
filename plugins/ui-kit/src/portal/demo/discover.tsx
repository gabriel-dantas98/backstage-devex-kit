import { useEffect, useState } from 'react';
import { useApi } from '@backstage/frontend-plugin-api';
import { catalogApiRef } from '@backstage/plugin-catalog-react';
import { type Entity } from '@backstage/catalog-model';
import { type PlatformIconName } from '@devex-kit/backstage-plugin-ui-kit-react';
import { Entry, Page, Sections, useSection } from './shared';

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
