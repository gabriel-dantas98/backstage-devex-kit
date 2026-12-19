import { useEffect, useRef, useState } from 'react';
import { useApi } from '@backstage/frontend-plugin-api';
import { catalogApiRef } from '@backstage/plugin-catalog-react';
import { type Entity, stringifyEntityRef } from '@backstage/catalog-model';
import { Link, useNavigate } from 'react-router-dom';
import { PlatformIcon } from '@devex-kit/backstage-plugin-ui-kit-react';
import { Entry } from './shared';
import { kinds } from '../kinds';

export function SearchDialog({ close }: { close: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const api = useApi(catalogApiRef);
  const navigate = useNavigate();
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<Entity[]>();
  const [failed, setFailed] = useState(false);
  const full = `/search?query=${encodeURIComponent(query.trim())}`;
  useEffect(() => {
    dialog.current?.showModal();
  }, []);
  useEffect(() => {
    let active = true;
    setResults(undefined);
    setFailed(false);
    const timer = window.setTimeout(() => {
      api
        .queryEntities({
          limit: 5,
          fields: [
            'kind',
            'metadata.name',
            'metadata.namespace',
            'metadata.description',
            'metadata.title',
          ],
          fullTextFilter: query.trim()
            ? {
                term: query.trim(),
                fields: [
                  'metadata.name',
                  'metadata.title',
                  'metadata.description',
                  'spec.owner',
                  'spec.system',
                ],
              }
            : undefined,
          filter: query.trim() ? undefined : { kind: 'Component' },
        })
        .then(
          response => {
            if (active) setResults(response.items);
          },
          () => {
            if (active) setFailed(true);
          },
        );
    }, 150);
    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [api, query]);
  let caption = query.trim() ? 'Top results' : 'Components';
  if (!results) caption = 'Searching…';
  if (results?.length === 0) caption = 'No matching entities';
  if (failed) caption = 'Catalog unavailable';
  return (
    <dialog
      className="demo-dialog"
      aria-label="Search"
      ref={dialog}
      onClose={close}
    >
      <div className="hub-shell dx-portal-page dx-demo">
        <form
          className="hub-search"
          onSubmit={event => {
            event.preventDefault();
            close();
            navigate(full);
          }}
        >
          <PlatformIcon name="search" size={18} />
          <input
            type="search"
            aria-label="Search DevEx Kit"
            placeholder="Search services, teams, APIs"
            value={query}
            onChange={e => setQuery(e.target.value)}
          />
          <button
            className="hub-button"
            type="button"
            aria-label="Close search"
            onClick={close}
          >
            Esc
          </button>
        </form>
        <div className="demo-caption" role="status">
          {caption}
        </div>
        <div onClick={close} role="presentation">
          {results?.map(({ kind, metadata }) => (
            <Entry
              key={stringifyEntityRef({
                kind,
                namespace: metadata.namespace,
                name: metadata.name,
              })}
              title={metadata.name}
              icon={kinds.get(kind.toLowerCase())?.[1] ?? 'box'}
              to={`/catalog/${
                metadata.namespace ?? 'default'
              }/${kind.toLowerCase()}/${metadata.name}`}
              description={metadata.description ?? metadata.title ?? kind}
              meta={kind}
            />
          ))}
          <Link to={full} className="hub-link">
            View Full Results <PlatformIcon name="chevron-right" size={14} />
          </Link>
        </div>
      </div>
    </dialog>
  );
}
