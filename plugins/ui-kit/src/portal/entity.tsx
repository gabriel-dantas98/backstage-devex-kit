import { useEffect } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { parseEntityRef, type Entity } from '@backstage/catalog-model';
import {
  useAsyncEntity,
  useEntity,
  useStarredEntity,
} from '@backstage/plugin-catalog-react';
import type { EntityHeaderLayoutProps } from '@backstage/plugin-catalog-react/alpha';
import {
  MetricsChart,
  PlatformIcon,
  YamlViewer,
  ensureFont,
} from '@devex-kit/backstage-plugin-ui-kit-react';
import { EntitySources } from '../blocks/showcase/connected';
import '../blocks/showcase/workspace.css';
import { Star } from './star';
import { kinds } from './kinds';
import './entity.css';

function EntityActions({ entity }: { entity: Entity }) {
  const { toggleStarredEntity, isStarredEntity } = useStarredEntity(entity);
  const [params, update] = useSearchParams();
  return (
    <div className="hub-line">
      <button
        className="hub-button"
        aria-pressed={isStarredEntity}
        onClick={toggleStarredEntity}
      >
        <Star filled={isStarredEntity} />
        {isStarredEntity ? 'Starred' : 'Star'}
      </button>
      <button
        className="hub-button"
        onClick={() => {
          const next = new URLSearchParams(params);
          next.set('inspect', 'yaml');
          update(next);
        }}
      >
        <PlatformIcon name="yaml" size={16} />
        Inspect YAML
      </button>
    </div>
  );
}

function entityPath(ref: string) {
  const { name, kind, namespace } = parseEntityRef(ref);
  return `/catalog/${[namespace, kind.toLowerCase(), name]
    .map(encodeURIComponent)
    .join('/')}`;
}

function Ownership({ entity }: { entity: Entity }) {
  const context = entity.relations?.filter(
    rel => rel.type === 'ownedBy' || rel.type === 'partOf',
  );
  return (
    <dl className="dx-entity-facts">
      {typeof entity.spec?.lifecycle === 'string' && (
        <div>
          <dt>Lifecycle</dt>
          <dd>{entity.spec.lifecycle}</dd>
        </div>
      )}
      {context?.map(({ targetRef, type }) => {
        const { name, kind } = parseEntityRef(targetRef);
        const label = type === 'ownedBy' ? 'Owner' : kind;
        return (
          <div key={type + targetRef}>
            <dt>{label}</dt>
            <dd>
              <Link className="hub-link" to={entityPath(targetRef)}>
                <PlatformIcon
                  name={kinds.get(kind.toLowerCase())?.[1] ?? 'box'}
                  size={15}
                />
                {name}
              </Link>
            </dd>
          </div>
        );
      })}
    </dl>
  );
}

export function CatalogHeader({ tabs, activeTabId }: EntityHeaderLayoutProps) {
  const { entity } = useAsyncEntity();
  useEffect(() => ensureFont('inter'), []);
  if (!entity) return <></>;
  const { metadata, spec } = entity;
  return (
    <header className="hub-shell dx-portal-page dx-entity-header">
      <div className="hub-body">
        <div className="hub-bar">
          <div className="hub-line">
            <Link to="/catalog" className="hub-link">
              Software catalog
            </Link>
            <PlatformIcon name="chevron-right" size={14} />
            {[
              entity.kind,
              spec?.type,
              metadata.namespace !== 'default' && metadata.namespace,
            ]
              .filter(Boolean)
              .join(' · ')}
          </div>
          <EntityActions entity={entity} />
        </div>
        <div className="hub-heading">
          <div className="hub-mark">
            <PlatformIcon
              name={kinds.get(entity.kind.toLowerCase())?.[1] ?? 'box'}
              size={26}
            />
          </div>
          <div>
            <h1>{metadata.title || metadata.name}</h1>
            <Ownership entity={entity} />
          </div>
        </div>
        {(tabs.length > 1 || (tabs[0] && 'items' in tabs[0])) && (
          <nav className="dx-entity-tabs" aria-label="Entity views">
            {tabs
              .flatMap(tab => ('items' in tab ? tab.items : [tab]))
              .map(tab => (
                <Link
                  key={tab.id}
                  to={tab.href}
                  aria-current={tab.id === activeTabId ? 'page' : undefined}
                >
                  {tab.label}
                </Link>
              ))}
          </nav>
        )}
      </div>
    </header>
  );
}

const relationTitles = new Map([
  ['dependsOn', 'Depends on'],
  ['dependencyOf', 'Used by'],
  ['providesApi', 'Provides'],
  ['consumesApi', 'Consumes'],
  ['apiProvidedBy', 'Provided by'],
  ['apiConsumedBy', 'Consumers'],
  ['owns', 'Owns'],
  ['hasPart', 'Includes'],
]);

function Relations({ entity }: { entity: Entity }) {
  const groups = new Map<string, string[]>();
  for (const { type, targetRef } of entity.relations ?? []) {
    if (type === 'ownedBy' || type === 'partOf') continue;
    const group = groups.get(type) ?? [];
    group.push(targetRef);
    groups.set(type, group);
  }
  if (!groups.size) return null;
  return (
    <aside className="dx-relations">
      <h2>
        <PlatformIcon name="network" />
        Relations
      </h2>
      {[...groups.entries()]
        .sort(([a], [b]) => a.localeCompare(b))
        .map(([type, refs]) => (
          <section key={type}>
            <h3>
              {relationTitles.get(type) ?? type.replace(/([A-Z])/g, ' $1')}
            </h3>
            {refs.sort().map(ref => {
              const { name, kind } = parseEntityRef(ref);
              return (
                <Link to={entityPath(ref)} key={ref}>
                  <PlatformIcon
                    name={kinds.get(kind.toLowerCase())?.[1] ?? 'box'}
                    size={17}
                  />
                  <span>{name}</span>
                  <small>{kind === 'api' ? 'API' : kind}</small>
                </Link>
              );
            })}
          </section>
        ))}
    </aside>
  );
}

export function CatalogOverview() {
  const { entity } = useEntity();
  const { metadata, spec } = entity;
  const serviceId = metadata.annotations?.['devex-kit.io/service-id'];
  const demo = metadata.annotations?.['devex-kit.io/demo'] === 'payments-api';
  return (
    <div className="hub-shell dx-portal-page dx-entity-content">
      <div className="hub-body">
        <div className="dx-entity-grid">
          <div>
            <section className="dx-entity-about">
              <h2>About</h2>
              <p>{metadata.description || metadata.name}</p>
              <div className="hub-line">
                {metadata.tags?.map(tag => (
                  <span key={tag}>{tag}</span>
                ))}
                {metadata.links
                  ?.filter(link => /^https?:\/\//i.test(link.url))
                  .map(link => (
                    <a
                      className="hub-link"
                      href={link.url}
                      key={link.url}
                      target="_blank"
                      rel="noreferrer"
                    >
                      {link.title || link.url}
                      <PlatformIcon name="arrow-up-right" size={14} />
                    </a>
                  ))}
              </div>
            </section>
            {typeof spec?.definition === 'string' && (
              <YamlViewer value={spec.definition} filename="definition.yaml" />
            )}
            {!serviceId && demo && (
              <>
                <div className="hub-context">
                  <h2>Operations</h2>
                  <div className="hub-line">
                    <Link className="hub-link" to="/ui-kit/service?view=logs">
                      <PlatformIcon name="logs" size={16} />
                      Inspect logs
                    </Link>
                    <Link
                      className="hub-link"
                      to="/ui-kit/service?view=changes"
                    >
                      <PlatformIcon name="pull-request" size={16} />
                      Review PR
                    </Link>
                  </div>
                </div>
                <MetricsChart title="Request performance" />
              </>
            )}
          </div>
          <Relations entity={entity} />
        </div>
        {serviceId && <EntitySources id={serviceId} />}
      </div>
    </div>
  );
}
