import { DEFAULT_NAMESPACE, type Entity } from '@backstage/catalog-model';

export const componentPath = ({ metadata }: Entity) =>
  `/catalog/${encodeURIComponent(
    metadata.namespace ?? DEFAULT_NAMESPACE,
  )}/component/${encodeURIComponent(metadata.name)}`;
