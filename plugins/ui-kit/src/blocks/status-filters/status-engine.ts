export type StatusTone = 'danger' | 'success' | 'info' | 'warning' | 'neutral';

export interface StatusDefinition {
  label: string;
  tone: StatusTone;
}

/** Data only. Counts are scoped to the search, before status and pagination. */
export function createStatusEngine<T, S extends string>(options: {
  statuses: Record<S, StatusDefinition>;
  statusOf: (item: T) => S;
  searchText: (item: T) => string;
}) {
  const { statuses, statusOf, searchText } = options;
  const keys = Object.keys(statuses) as S[];
  const search = (items: readonly T[], query: string) => {
    const q = query.trim().toLowerCase();
    return items.filter(
      item => !q || searchText(item).toLowerCase().includes(q),
    );
  };
  const filter = (items: readonly T[], selected: S | null) =>
    items.filter(item => selected === null || statusOf(item) === selected);
  const summarize = (items: readonly T[]) => {
    const counts = Object.fromEntries(keys.map(key => [key, 0])) as Record<
      S,
      number
    >;
    for (const item of items) counts[statusOf(item)]++;
    return {
      total: items.length,
      counts,
      facets: keys.map(key => ({ key, ...statuses[key], count: counts[key] })),
    };
  };
  return { statuses, search, filter, summarize };
}
