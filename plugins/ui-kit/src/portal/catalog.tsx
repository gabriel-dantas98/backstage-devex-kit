import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  DEFAULT_NAMESPACE,
  parseEntityRef,
  type Entity,
} from '@backstage/catalog-model';
import { useApi } from '@backstage/frontend-plugin-api';
import {
  catalogApiRef,
  useStarredEntities,
} from '@backstage/plugin-catalog-react';
import {
  ensureFont,
  PlatformIcon,
} from '@devex-kit/backstage-plugin-ui-kit-react';
import '../blocks/showcase/workspace.css';
import './catalog.css';

import { Star } from './star';
import { kinds } from './kinds';

const orders = [
  { value: 'name', label: 'Name A–Z', field: 'metadata.name', order: 'asc' },
  {
    value: 'reverse',
    label: 'Name Z–A',
    field: 'metadata.name',
    order: 'desc',
  },
  { value: 'kind', label: 'Kind', field: 'kind', order: 'asc' },
  { value: 'owner', label: 'Owner', field: 'spec.owner', order: 'asc' },
] as const;

const fields = [
  'kind',
  'metadata.name',
  'metadata.namespace',
  'metadata.title',
  'metadata.description',
  'metadata.tags',
  'spec.owner',
  'spec.lifecycle',
  'spec.type',
  'spec.system',
];
const pageSize = 24;
type Facets = Record<string, { value: string; count: number }[]>;
type Result = { items: Entity[]; totalItems: number };

const ownerName = (ref: string) => ref.replace(/^group:(default\/)?/i, '');

function CatalogItem({
  entity,
  starred,
  toggle,
}: {
  entity: Entity;
  starred: boolean;
  toggle: () => void;
}) {
  const { kind, metadata, spec } = entity;
  const namespace = metadata.namespace ?? DEFAULT_NAMESPACE;
  const key = kind.toLowerCase();
  const icon = kinds.get(key)?.[1] ?? 'box';
  const owner = typeof spec?.owner === 'string' ? ownerName(spec.owner) : '';
  const lifecycle = typeof spec?.lifecycle === 'string' ? spec.lifecycle : '';
  const type = typeof spec?.type === 'string' && spec.type;
  const tags = metadata.tags ?? [];
  const path = [namespace, key, metadata.name]
    .map(encodeURIComponent)
    .join('/');
  return (
    <li>
      <Link className="dx-cat-item" to={`/catalog/${path}`} data-kind={key}>
        <div className="dx-cat-name">
          <span className="dx-cat-icon">
            <PlatformIcon name={icon} size={20} />
          </span>
          <div>
            <strong>
              {namespace !== DEFAULT_NAMESPACE && `${namespace}/`}
              {metadata.name}
            </strong>
            <small>
              {kind}
              {type && ` · ${type}`}
            </small>
          </div>
        </div>
        <div className="dx-cat-details">
          <p>{metadata.description || metadata.title || 'No description'}</p>
          {tags.length > 0 && (
            <div className="dx-cat-tags">
              {tags.slice(0, 3).map(tag => (
                <span key={tag}>{tag}</span>
              ))}
              {tags.length > 3 && (
                <span title={tags.slice(3).join(', ')}>+{tags.length - 3}</span>
              )}
            </div>
          )}
        </div>
        <span className="dx-cat-owner">
          <PlatformIcon name="users" size={15} />
          {owner || 'Unassigned'}
        </span>
        {lifecycle && (
          <span className="dx-cat-stage" data-stage={lifecycle.toLowerCase()}>
            {lifecycle}
          </span>
        )}
      </Link>
      <button
        className="dx-cat-star"
        type="button"
        aria-label={`Star ${metadata.name}`}
        aria-pressed={starred}
        title={starred ? 'Remove from starred' : 'Add to starred'}
        onClick={toggle}
      >
        <Star filled={starred} />
      </button>
    </li>
  );
}

function Filter({
  label,
  values,
  current,
  onChange,
}: {
  label: string;
  values: Facets[string];
  current: string;
  onChange: (value: string) => void;
}) {
  return (
    <select
      aria-label={label}
      value={current}
      onChange={event => onChange(event.target.value)}
    >
      <option value="">{label}</option>
      {current && !values.some(item => item.value === current) && (
        <option value={current}>{current}</option>
      )}
      {values.map(({ value }) => (
        <option key={value} value={value}>
          {ownerName(value)}
        </option>
      ))}
    </select>
  );
}

export function CatalogIndex({
  section = 'catalog',
}: { section?: 'catalog' | 'apis' | 'search' } = {}) {
  const apis = section === 'apis';
  const search = section === 'search';
  const queryKey = search ? 'query' : 'q';
  const api = useApi(catalogApiRef);
  const [params, setParams] = useSearchParams();
  const [refresh, reload] = useState(0);
  const [facets, setFacets] = useState<Facets>({});
  const [filterError, setFilterError] = useState(false);
  const [result, setResult] = useState<Result>();
  const [failed, setFailed] = useState(false);
  const [pending, setPending] = useState(true);
  const term = params.get(queryKey) ?? '';
  const { starredEntities, isStarredEntity, toggleStarredEntity } =
    useStarredEntities();
  const selected = (
    apis ? 'api' : params.get('kind') || (term || search ? 'all' : 'component')
  ).toLowerCase();
  const stars = selected === 'starred' ? starredEntities : undefined;
  const kind = selected === 'all' || stars ? '' : selected;
  const lifecycle = params.get('lifecycle') ?? '';
  const owner = params.get('owner') ?? '';
  const list = params.get('view') === 'list';
  const order =
    orders.find(item => item.value === params.get('sort')) ?? orders[0];
  const page = Math.max(
    1,
    Math.min(100000, Number.parseInt(params.get('page') ?? '', 10) || 1),
  );
  const filtered = Boolean(term || stars || lifecycle || owner || page > 1);
  function update(changes: Record<string, string>) {
    const next = new URLSearchParams(params);
    if (!('view' in changes)) next.delete('page');
    for (const [name, value] of Object.entries(changes)) {
      const key = name === 'q' ? queryKey : name;
      if (value) next.set(key, value);
      else next.delete(key);
    }
    setParams(next, { replace: 'q' in changes });
  }

  useEffect(() => ensureFont('inter'), []);
  useEffect(() => {
    let current = true;
    setFilterError(false);
    api
      .getEntityFacets({ facets: ['kind', 'spec.lifecycle', 'spec.owner'] })
      .then(
        response => {
          if (!current) return;
          setFacets(response.facets);
        },
        () => {
          if (current) setFilterError(true);
        },
      );
    return () => {
      current = false;
    };
  }, [api, refresh]);

  // Search and filter on the server so the result spans the entire catalog.
  useEffect(() => {
    let current = true;
    setPending(true);
    setFailed(false);
    const timer = window.setTimeout(
      () => {
        if (stars?.size === 0) {
          setResult({ items: [], totalItems: 0 });
          setPending(false);
          return;
        }
        api
          .queryEntities({
            // Match whole entity references before pagination, including namespace.
            query: stars
              ? {
                  $any: [...stars].map(ref => {
                    const target = parseEntityRef(ref);
                    return {
                      kind: target.kind,
                      'metadata.name': target.name,
                      'metadata.namespace': target.namespace,
                    };
                  }),
                }
              : undefined,
            fields,
            limit: pageSize,
            offset: (page - 1) * pageSize,
            filter: {
              ...(kind && { kind }),
              ...(owner && { 'spec.owner': owner }),
              ...(lifecycle && { 'spec.lifecycle': lifecycle }),
            },
            orderFields: { field: order.field, order: order.order },
            fullTextFilter: term.trim()
              ? {
                  term,
                  fields: [
                    'metadata.name',
                    'metadata.title',
                    'metadata.description',
                    'spec.owner',
                    'spec.system',
                  ],
                }
              : undefined,
          })
          .then(
            response => {
              if (!current) return;
              setResult(response);
              setPending(false);
            },
            () => {
              if (!current) return;
              setFailed(true);
              setPending(false);
            },
          );
      },
      term ? 200 : 0,
    );
    return () => {
      current = false;
      window.clearTimeout(timer);
    };
  }, [api, refresh, term, kind, stars, lifecycle, owner, order, page]);

  const allKinds = [...(facets.kind ?? [])].sort((a, b) => b.count - a.count);
  const total = result?.totalItems ?? 0;
  const clear = () => update({ q: '', kind: 'all', lifecycle: '', owner: '' });
  const noResults = filtered
    ? 'No matching entities. Try another search or reset filters.'
    : 'No entities in the catalog yet.';
  const refreshCatalog = () => reload(r => r + 1);
  return (
    <div className="hub-shell dx-portal-page dx-cat">
      <div className="hub-body">
        <div className="hub-heading">
          <h1>
            {
              { apis: 'APIs', search: 'Search', catalog: 'Software catalog' }[
                section
              ]
            }
          </h1>
          <Link className="hub-button primary" to="/create">
            <PlatformIcon name="plus" size={16} />
            Create
          </Link>
        </div>
        {!apis && (
          <nav className="hub-tabs" aria-label="Entity kinds">
            <button
              type="button"
              aria-current={selected === 'all' ? 'page' : undefined}
              onClick={() => update({ kind: 'all' })}
            >
              <PlatformIcon name="grid" size={15} />
              All
              {allKinds.length > 0 && (
                <span>
                  {allKinds.reduce((sum, item) => sum + item.count, 0)}
                </span>
              )}
            </button>
            <button
              type="button"
              aria-current={stars ? 'page' : undefined}
              onClick={() => update({ kind: 'starred' })}
            >
              <Star filled={Boolean(stars)} /> Starred{' '}
              <span>{starredEntities.size}</span>
            </button>
            {allKinds.map(({ value, count }) => {
              const key = value.toLowerCase();
              const [label, icon] = kinds.get(key) ?? [value, 'box'];
              return (
                <button
                  type="button"
                  key={key}
                  aria-current={kind.toLowerCase() === key ? 'page' : undefined}
                  onClick={() => update({ kind: value })}
                >
                  <PlatformIcon name={icon} size={15} />
                  {label} <span>{count}</span>
                </button>
              );
            })}
          </nav>
        )}
        <div className="dx-cat-toolbar">
          <label className="hub-search">
            <PlatformIcon name="search" size={16} />
            <input
              type="search"
              value={term}
              onChange={event => update({ q: event.target.value })}
              aria-label={apis ? 'Search APIs' : 'Search catalog'}
              placeholder="Search by name, owner or system"
            />
          </label>
          <Filter
            label="Owner"
            values={facets['spec.owner'] ?? []}
            current={owner}
            onChange={value => update({ owner: value })}
          />
          <Filter
            label="Lifecycle"
            values={facets['spec.lifecycle'] ?? []}
            current={lifecycle}
            onChange={value => update({ lifecycle: value })}
          />
          <button
            type="button"
            className="hub-button"
            title="Refresh catalog"
            aria-label="Refresh catalog"
            disabled={pending}
            onClick={refreshCatalog}
          >
            <PlatformIcon name="refresh" size={16} />
          </button>
        </div>
        {filterError && (
          <p role="alert" className="hub-alert">
            Catalog filters are unavailable. Refresh to retry.
          </p>
        )}
        <div className="dx-cat-controls">
          <h2>
            {stars
              ? 'Starred'
              : kinds.get(kind)?.[0] ?? (kind || 'All entities')}
          </h2>
          <span role="status">
            {pending && 'Loading…'}
            {!pending && !failed && total}
          </span>
          {filtered && (
            <button className="hub-link" type="button" onClick={clear}>
              Reset filters
            </button>
          )}
          <select
            aria-label="Sort by"
            value={order.value}
            onChange={event => update({ sort: event.target.value })}
          >
            {orders.map(item => (
              <option key={item.value} value={item.value}>
                {item.label}
              </option>
            ))}
          </select>
          <div className="hub-switch" role="group" aria-label="Catalog view">
            <button
              type="button"
              aria-label="Grid view"
              title="Grid view"
              aria-pressed={!list}
              onClick={() => update({ view: '' })}
            >
              <PlatformIcon name="grid" size={16} />
            </button>
            <button
              type="button"
              aria-label="List view"
              title="List view"
              aria-pressed={list}
              onClick={() => update({ view: 'list' })}
            >
              <PlatformIcon name="logs" size={16} />
            </button>
          </div>
        </div>
        {failed && (
          <div className="dx-cat-empty" role="alert">
            <PlatformIcon name="warning" size={26} />
            Could not load the catalog.
            <button
              type="button"
              className="hub-button"
              onClick={refreshCatalog}
            >
              Try again
            </button>
          </div>
        )}
        {!failed && !pending && !result?.items.length && (
          <div className="dx-cat-empty">
            <PlatformIcon name="search" size={26} />
            {stars?.size === 0
              ? 'Select the star on a catalog entry to save it here.'
              : noResults}
          </div>
        )}
        {!failed && result && result.items.length > 0 && (
          <>
            <ul
              className={list ? 'dx-cat-results dx-cat-list' : 'dx-cat-results'}
              aria-label="Catalog entities"
              aria-busy={pending}
            >
              {result.items.map(entity => (
                <CatalogItem
                  key={`${entity.kind}:${entity.metadata.namespace}/${entity.metadata.name}`}
                  entity={entity}
                  starred={isStarredEntity(entity)}
                  toggle={() => toggleStarredEntity(entity)}
                />
              ))}
            </ul>
            {total > pageSize && (
              <div className="hub-footer">
                <button
                  className="hub-button"
                  type="button"
                  disabled={page === 1 || pending}
                  onClick={() => update({ page: String(page - 1) })}
                >
                  Previous
                </button>
                Page {page} of {Math.ceil(total / pageSize)}
                <button
                  className="hub-button"
                  type="button"
                  disabled={page * pageSize >= total || pending}
                  onClick={() => update({ page: String(page + 1) })}
                >
                  Next
                </button>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
