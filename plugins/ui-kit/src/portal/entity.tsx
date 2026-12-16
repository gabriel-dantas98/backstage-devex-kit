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
        {isStarredEntity ? '★ Starred' : '☆ Star'}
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

export function CatalogHeader({ tabs, activeTabId }: EntityHeaderLayoutProps) {
  const { entity } = useAsyncEntity();
  useEffect(() => ensureFont('inter'), []);
  if (!entity) return <></>;
  const { metadata, spec } = entity;
  return (
    <header className="hub-shell dx-entity-header">
      <div className="hub-bar">
        <div className="hub-line">
          <Link to="/catalog" className="hub-link">
            Software catalog
          </Link>
          <PlatformIcon name="chevron-right" size={14} />
          {entity.kind}
        </div>
        <EntityActions entity={entity} />
      </div>
      <div className="hub-body">
        <div className="hub-heading">
          <div className="hub-mark">
            <PlatformIcon
              name={kinds.get(entity.kind.toLowerCase())?.[1] ?? 'box'}
              size={26}
            />
          </div>
          <div>
            <h1>{metadata.title || metadata.name}</h1>
            <div className="hub-info">
              {[metadata.namespace ?? 'default', spec?.type, spec?.lifecycle]
                .filter(Boolean)
                .join(' · ')}
            </div>
          </div>
        </div>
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
      </div>
    </header>
  );
}

function Relations({ entity }: { entity: Entity }) {
  const links = [...(entity.relations ?? [])].sort(
    (a, b) =>
      a.type.localeCompare(b.type) || a.targetRef.localeCompare(b.targetRef),
  );
  return (
    <section className="dx-relations">
      <h2>
        <PlatformIcon name="network" />
        Relations <small>{links.length}</small>
      </h2>
      {!links.length && <p>No relations registered.</p>}
      {links.map(({ targetRef, type }) => {
        const { name, kind, namespace } = parseEntityRef(targetRef);
        const path = [namespace, kind.toLowerCase(), name]
          .map(encodeURIComponent)
          .join('/');
        return (
          <Link key={type + targetRef} to={`/catalog/${path}`}>
            <PlatformIcon name={kinds.get(kind.toLowerCase())?.[1] ?? 'box'} />
            <div>
              <small>
                {type.replace(/([A-Z])/g, ' $1')} ·{' '}
                {kind === 'api' ? 'API' : kind}
              </small>
              {name}
            </div>
            <PlatformIcon name="chevron-right" size={15} />
          </Link>
        );
      })}
    </section>
  );
}

export function CatalogOverview() {
  const { entity } = useEntity();
  const { metadata, spec } = entity;
  const serviceId = metadata.annotations?.['devex-kit.io/service-id'];
  const demo = metadata.annotations?.['devex-kit.io/demo'] === 'payments-api';
  return (
    <div className="hub-shell dx-entity-content">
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
                <strong>Operations · Demo data</strong>
                <div className="hub-line">
                  <Link className="hub-link" to="/ui-kit/service?view=logs">
                    <PlatformIcon name="logs" size={16} />
                    Inspect logs
                  </Link>
                  <Link className="hub-link" to="/ui-kit/service?view=changes">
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
  );
}
