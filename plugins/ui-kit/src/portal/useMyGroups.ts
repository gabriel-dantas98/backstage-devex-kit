import { useEffect, useState } from 'react';
import { coreApis, useApi, useRouteRef } from '@backstage/frontend-plugin-api';
import { catalogApiRef, entityRouteRef } from '@backstage/plugin-catalog-react';
import { getCompoundEntityRef } from '@backstage/catalog-model';

export function useMyGroups() {
  const identity = useApi(coreApis.identity);
  const catalog = useApi(catalogApiRef);
  const entity = useRouteRef(entityRouteRef);
  const [groups, setGroups] = useState<{ href: string; title: string }[]>([]);
  useEffect(() => {
    let active = true;
    async function resolve() {
      const { userEntityRef } = await identity.getBackstageIdentity();
      const { items } = await catalog.getEntities({
        filter: { kind: 'Group', 'relations.hasMember': userEntityRef },
        fields: ['kind', 'metadata'],
      });
      if (active && entity)
        setGroups(
          items
            .map(item => ({
              title: item.metadata.title ?? item.metadata.name,
              href: entity({ ...getCompoundEntityRef(item), kind: 'group' }),
            }))
            .sort((a, b) => a.title.localeCompare(b.title)),
        );
    }
    resolve().catch(() => {
      if (active) setGroups([]);
    });
    return () => {
      active = false;
    };
  }, [catalog, identity, entity]);
  return groups;
}
