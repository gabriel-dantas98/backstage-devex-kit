import { useCallback, useEffect, useMemo, useState } from 'react';
import { identityApiRef, useApi } from '@backstage/frontend-plugin-api';
import { stringifyEntityRef, type Entity } from '@backstage/catalog-model';
import {
  catalogApiRef,
  useStarredEntities,
} from '@backstage/plugin-catalog-react';

export const OWNED_LIMIT = 100;

const fields = [
  'kind',
  'metadata.name',
  'metadata.namespace',
  'metadata.description',
  'spec.type',
];
const none: readonly string[] = [];

interface Loaded {
  state: 'loading' | 'ready' | 'error';
  items: Entity[];
  total: number;
}
const loading: Loaded = { state: 'loading', items: [], total: 0 };
const failed: Loaded = { state: 'error', items: [], total: 0 };

function useLoaded(
  read: () => Promise<Omit<Loaded, 'state'>>,
  attempt: number,
): Loaded {
  const [result, setResult] = useState({
    read,
    attempt,
    value: loading,
  });
  useEffect(() => {
    let current = true;
    const finish = (value: Loaded) => {
      if (current) setResult({ read, attempt, value });
    };
    read().then(
      value => finish({ ...value, state: 'ready' }),
      () => finish(failed),
    );
    return () => {
      current = false;
    };
  }, [read, attempt]);
  // A result from an earlier query must not be shown as the current one.
  return result.read === read && result.attempt === attempt
    ? result.value
    : loading;
}

/** Components the signed-in user's teams own, and the ones they starred. */
export function useServices() {
  const catalog = useApi(catalogApiRef);
  const identity = useApi(identityApiRef);
  const { starredEntities } = useStarredEntities();
  const [attempt, setAttempt] = useState(0);

  const starredKey = [...starredEntities]
    .filter(ref => ref.startsWith('component:'))
    .sort()
    .join('\n');
  const starredRefs = useMemo(
    () => (starredKey ? starredKey.split('\n') : none),
    [starredKey],
  );

  const readOwned = useCallback(async () => {
    const { ownershipEntityRefs } = await identity.getBackstageIdentity();
    if (!ownershipEntityRefs.length) return { items: [], total: 0 };
    const { items, totalItems } = await catalog.queryEntities({
      filter: { kind: 'Component', 'relations.ownedBy': ownershipEntityRefs },
      fields,
      orderFields: { field: 'metadata.name', order: 'asc' },
      limit: OWNED_LIMIT,
    });
    return { items, total: totalItems };
  }, [catalog, identity]);

  const readStarred = useCallback(async () => {
    if (!starredRefs.length) return { items: [], total: 0 };
    const response = await catalog.getEntitiesByRefs({
      entityRefs: [...starredRefs],
      fields,
    });
    const items = response.items.flatMap(entity => entity ?? []);
    return { items, total: items.length };
  }, [catalog, starredRefs]);

  const owned = useLoaded(readOwned, attempt);
  const starred = useLoaded(readStarred, attempt);
  const ownedRefs = useMemo(
    () =>
      owned.state === 'loading'
        ? undefined
        : owned.items.map(entity => stringifyEntityRef(entity)),
    [owned],
  );
  return {
    owned,
    starred,
    ownedRefs,
    starredRefs,
    retry: () => setAttempt(value => value + 1),
  };
}

export type Services = ReturnType<typeof useServices>;
