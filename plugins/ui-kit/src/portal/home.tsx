import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  coreApis,
  useApi,
  useAppNavigate,
} from '@backstage/frontend-plugin-api';
import {
  DEFAULT_NAMESPACE,
  stringifyEntityRef,
  type Entity,
} from '@backstage/catalog-model';
import {
  catalogApiRef,
  useStarredEntities,
} from '@backstage/plugin-catalog-react';
import {
  ensureFont,
  PipelinesSummary,
  PlatformIcon,
  type PlatformIconName,
} from '@devex-kit/backstage-plugin-ui-kit-react';
import '../blocks/showcase/workspace.css';
import { Star } from './star';
import './home.css';
import { Reports } from './reports';

const tools = [
  [
    'activity',
    'Developer hub',
    'Deployments, logs and traces',
    '/ui-kit/service',
  ],
  ['bot', 'Platform Bots', 'Investigate with an assistant', '/platform-bots'],
  [
    'grid',
    'UI Showcase',
    'Preview components and copy JSX',
    '/ui-kit/showcase',
  ],
] as const;

const fields = [
  'kind',
  'metadata.name',
  'metadata.namespace',
  'metadata.description',
  'spec.type',
  'spec.lifecycle',
  'spec.owner',
];
const icons = new Map<string, PlatformIconName>([
  ['service', 'server'],
  ['website', 'globe'],
  ['library', 'book'],
  ['worker', 'layers'],
]);

function ComponentRow({
  entity,
  starred,
  toggle,
}: {
  entity: Entity;
  starred: boolean;
  toggle: () => void;
}) {
  const { name, namespace = DEFAULT_NAMESPACE, description } = entity.metadata;
  const type = String(entity.spec?.type ?? 'component');
  const owner = String(entity.spec?.owner ?? 'Unassigned').replace(
    /^group:(default\/)?/i,
    '',
  );
  const lifecycle = String(entity.spec?.lifecycle ?? '');
  return (
    <li>
      <Link
        className="home-component"
        to={`/catalog/${encodeURIComponent(
          namespace,
        )}/component/${encodeURIComponent(name)}`}
      >
        <span className="home-symbol" data-type={type}>
          <PlatformIcon name={icons.get(type) ?? 'box'} />
        </span>
        <span className="home-summary">
          <strong>
            {namespace !== DEFAULT_NAMESPACE && `${namespace}/`}
            {name}
          </strong>
          <span>{description || type}</span>
        </span>
        <span className="home-owner">
          <PlatformIcon name="users" size={14} />
          {owner}
        </span>
        {lifecycle && (
          <span className="home-stage" data-stage={lifecycle}>
            {lifecycle}
          </span>
        )}
      </Link>
      <button
        type="button"
        className="home-star"
        aria-pressed={starred}
        aria-label={`Star ${name}`}
        title={starred ? 'Remove from starred' : 'Add to starred'}
        onClick={toggle}
      >
        <Star filled={starred} />
      </button>
    </li>
  );
}

const pageSize = 7;

function Components() {
  const catalog = useApi(catalogApiRef);
  const { isStarredEntity, toggleStarredEntity, starredEntities } =
    useStarredEntities();
  const [starsOnly, showStars] = useState(false);
  const [attempt, retry] = useState(0);
  const [result, setResult] = useState<
    { items: Entity[]; total: number } | 'failed'
  >();
  const refs = starsOnly ? starredEntities : undefined;

  useEffect(() => {
    let current = true;
    async function read() {
      if (refs) {
        const componentRefs = [...refs].filter(ref =>
          ref.startsWith('component:'),
        );
        if (!componentRefs.length) return { items: [], total: 0 };
        const response = await catalog.getEntitiesByRefs({
          entityRefs: componentRefs,
          fields,
        });
        const items = response.items.filter((e): e is Entity => Boolean(e));
        return { items, total: items.length };
      }
      const response = await catalog.queryEntities({
        filter: { kind: 'Component' },
        fields,
        orderFields: { field: 'metadata.name', order: 'asc' },
        limit: pageSize,
      });
      return { items: response.items, total: response.totalItems };
    }
    setResult(undefined);
    read().then(
      data => {
        if (current) setResult(data);
      },
      () => {
        if (current) setResult('failed');
      },
    );
    return () => {
      current = false;
    };
  }, [catalog, refs, attempt]);

  return (
    <section className="home-panel" aria-label="Software catalog">
      <div className="home-title">
        <h2>Software catalog</h2>
        <div className="hub-switch" role="group" aria-label="Catalog view">
          <button
            type="button"
            aria-pressed={!starsOnly}
            onClick={() => showStars(false)}
          >
            All
          </button>
          <button
            type="button"
            aria-pressed={starsOnly}
            onClick={() => showStars(true)}
          >
            Starred
          </button>
        </div>
      </div>
      {!result && (
        <p role="status" className="home-empty">
          Loading components…
        </p>
      )}
      {result === 'failed' && (
        <div className="home-empty" role="alert">
          Could not load the catalog.{' '}
          <button
            type="button"
            className="hub-link"
            onClick={() => retry(i => i + 1)}
          >
            Try again
          </button>
        </div>
      )}
      {result &&
        result !== 'failed' &&
        (result.items.length ? (
          <ul className="home-list">
            {result.items.map(entity => (
              <ComponentRow
                key={stringifyEntityRef(entity)}
                entity={entity}
                starred={isStarredEntity(entity)}
                toggle={() => toggleStarredEntity(entity)}
              />
            ))}
          </ul>
        ) : (
          <p role="status" className="home-empty">
            {starsOnly
              ? 'Select the star beside a component to save it here.'
              : 'No components are visible in the catalog.'}
          </p>
        ))}
      <footer>
        <span>
          {result &&
            result !== 'failed' &&
            `${
              result.items.length < result.total
                ? `${result.items.length} of `
                : ''
            }${result.total} ${
              result.total === 1 ? 'component' : 'components'
            }`}
        </span>
        <Link to="/catalog" className="hub-link">
          View catalog <PlatformIcon name="chevron-right" size={15} />
        </Link>
      </footer>
    </section>
  );
}

export function PortalHome({ children }: { children?: React.ReactNode }) {
  const [widgets, setWidgets] = useState(false);
  const flags = useApi(coreApis.featureFlags);
  const navigate = useAppNavigate();
  const [params] = useSearchParams();
  useEffect(() => ensureFont('inter'), []);
  return (
    <div className="hub-shell dx-portal-page">
      <div className="hub-body portal-home">
        <div className="hub-heading">
          <h1>Developer home</h1>
          <Link className="hub-button primary" to="/create">
            <PlatformIcon name="plus" size={17} />
            Create component
          </Link>
        </div>
        <form
          className="hub-search"
          role="search"
          onSubmit={event => {
            event.preventDefault();
            const term = String(
              new FormData(event.currentTarget).get('q') ?? '',
            ).trim();
            navigate(
              term ? `/catalog?q=${encodeURIComponent(term)}` : '/catalog',
            );
          }}
        >
          <PlatformIcon name="search" size={19} />
          <input
            name="q"
            type="search"
            aria-label="Search catalog"
            placeholder="Search services, teams, APIs"
          />
          <button className="hub-button" type="submit">
            Search
          </button>
        </form>
        {(params.get('reports') === '1' || flags.isActive('devex-reports')) && (
          <Reports />
        )}
        <div className="home-grid">
          <Components />
          <div className="home-rail">
            <section className="home-panel">
              <div className="home-title">
                <h2>Pipeline activity</h2>
                <span className="home-stage">Demo data</span>
              </div>
              <div className="home-runs">
                <PipelinesSummary limit={3} />
              </div>
              <footer>
                <Link to="/ui-kit/pipelines" className="hub-link">
                  Review pipelines{' '}
                  <PlatformIcon name="chevron-right" size={15} />
                </Link>
              </footer>
            </section>
            <nav className="home-panel" aria-label="Developer tools">
              <div className="home-title">
                <h2>Developer tools</h2>
                <Link
                  className="home-settings"
                  to="/theme-customizer"
                  aria-label="Customize theme"
                  title="Customize theme"
                >
                  <PlatformIcon name="palette" />
                </Link>
              </div>
              {tools.map(([icon, label, hint, to]) => (
                <Link key={to} className="home-tool" to={to}>
                  <span className="home-symbol">
                    <PlatformIcon name={icon} />
                  </span>
                  <span className="home-summary">
                    <strong>{label}</strong>
                    <span>{hint}</span>
                  </span>
                  <PlatformIcon name="chevron-right" size={16} />
                </Link>
              ))}
            </nav>
          </div>
        </div>
        {children && (
          <details
            className="dx-widget-area"
            onToggle={event => {
              if (event.currentTarget.open) setWidgets(true);
            }}
          >
            <summary>My widgets</summary>
            {widgets && children}
          </details>
        )}
      </div>
    </div>
  );
}
