import { stringifyEntityRef, type Entity } from '@backstage/catalog-model';
import type { FeedItem } from '@devex-kit/backstage-plugin-ui-kit-react';
import { componentPath } from './paths';

// ENTITY_STATUS_CATALOG_PROCESSING_TYPE in @backstage/catalog-client.
const PROCESSING = 'backstage.io/catalog-processing';

type WithStatus = Entity & {
  status?: { items?: { type: string; level: string }[] };
};

/** Catalog problems the owning team can fix. The catalog has no date for them. */
export function catalogItems(entities: readonly Entity[]): FeedItem[] {
  return entities.flatMap(entity => {
    const entityRef = stringifyEntityRef(entity);
    const { name } = entity.metadata;
    const base = {
      audience: { type: 'entity', entityRef } as const,
      needsAction: true,
      tone: 'warning' as const,
      action: { label: `Open ${name}`, href: componentPath(entity) },
    };
    const items: FeedItem[] = [];
    if (entity.metadata.annotations?.['backstage.io/orphan'] === 'true')
      items.push({
        ...base,
        id: `${entityRef}#orphan`,
        title: `${name} lost its catalog source`,
      });
    const failed = (entity as WithStatus).status?.items?.some(
      ({ type, level }) => type === PROCESSING && level === 'error',
    );
    if (failed)
      items.push({
        ...base,
        id: `${entityRef}#processing`,
        title: `${name} has a catalog processing error`,
      });
    return items;
  });
}
