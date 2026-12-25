import { Link } from 'react-router-dom';
import {
  DEFAULT_NAMESPACE,
  stringifyEntityRef,
  type Entity,
} from '@backstage/catalog-model';
import {
  PlatformIcon,
  type PlatformIconName,
} from '@devex-kit/backstage-plugin-ui-kit-react';
import { componentPath } from '../feed/paths';
import { OWNED_LIMIT, type Services } from '../feed/useServices';

const LIMIT = 6;
const icons = new Map<string, PlatformIconName>([
  ['service', 'server'],
  ['website', 'globe'],
  ['library', 'book'],
  ['worker', 'layers'],
]);

function ServiceLink({ entity, urgent }: { entity: Entity; urgent: boolean }) {
  const { name, namespace = DEFAULT_NAMESPACE, description } = entity.metadata;
  const type = String(entity.spec?.type ?? 'component');
  return (
    <li>
      <Link className="home-service" to={componentPath(entity)}>
        <span className="home-symbol" data-type={type}>
          <PlatformIcon name={icons.get(type) ?? 'box'} />
        </span>
        <span className="home-summary">
          <strong>
            {namespace !== DEFAULT_NAMESPACE && `${namespace}/`}
            {name}
          </strong>
          {urgent ? (
            <span className="home-urgent">Needs you</span>
          ) : (
            <span>{description || type}</span>
          )}
        </span>
      </Link>
    </li>
  );
}

export function YourServices({
  services: { owned, starred, retry },
  urgent,
}: {
  services: Services;
  /** Refs with an item in "Needs you". They come first. */
  urgent: readonly string[];
}) {
  const byRef = new Map(
    [...owned.items, ...starred.items].map(entity => [
      stringifyEntityRef(entity),
      entity,
    ]),
  );
  const first = [...new Set(urgent)].filter(ref => byRef.has(ref));
  const refs = [...new Set([...first, ...byRef.keys()])].slice(0, LIMIT);
  const failed = owned.state === 'error' || starred.state === 'error';
  const loading = owned.state === 'loading' || starred.state === 'loading';

  return (
    <section className="home-panel" aria-label="Your services">
      <div className="home-title">
        <h2>Your services</h2>
        <Link to="/catalog" className="hub-link">
          View catalog <PlatformIcon name="chevron-right" size={15} />
        </Link>
      </div>
      {refs.length > 0 && (
        <ul className="home-services">
          {refs.map(ref => (
            <ServiceLink
              key={ref}
              entity={byRef.get(ref)!}
              urgent={first.includes(ref)}
            />
          ))}
        </ul>
      )}
      {failed && (
        <div className="home-empty" role="alert">
          Could not load your services.{' '}
          <button type="button" className="hub-link" onClick={retry}>
            Try again
          </button>
        </div>
      )}
      {!failed && loading && (
        <p role="status" className="home-empty">
          Loading your services…
        </p>
      )}
      {!failed && !loading && !refs.length && (
        <p role="status" className="home-empty">
          Star services in the <Link to="/catalog">catalog</Link> to follow them
          here.
        </p>
      )}
      {owned.total > OWNED_LIMIT && (
        <p className="home-empty">
          Your teams own {owned.total} components. The feed covers the first{' '}
          {OWNED_LIMIT}.
        </p>
      )}
    </section>
  );
}
