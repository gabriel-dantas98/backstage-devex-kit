import { useCallback, useEffect, useRef, useState } from 'react';
import { useApi, useApiHolder } from '@backstage/frontend-plugin-api';
import {
  feedApiRef,
  type FeedContext,
  type FeedEntry,
  type FeedSource,
} from '@devex-kit/backstage-plugin-ui-kit-react';

export const SOURCE_TIMEOUT_MS = 10_000;

type SourceState = 'loading' | 'ready' | 'error';
interface SourceResult {
  state: SourceState;
  entries: FeedEntry[];
}

/** Rejects after the time limit, even when the source ignores `signal`. */
async function loadSource(
  source: FeedSource,
  context: Omit<FeedContext, 'signal'>,
  controller: AbortController,
): Promise<FeedEntry[]> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    const { items, demo } = await Promise.race([
      source.load({ ...context, signal: controller.signal }),
      new Promise<never>((_, reject) => {
        timer = setTimeout(() => {
          reject(new Error('Timed out'));
          controller.abort();
        }, SOURCE_TIMEOUT_MS);
      }),
    ]);
    return items.map(item => ({
      sourceId: source.id,
      sourceTitle: source.title,
      demo,
      item,
    }));
  } finally {
    clearTimeout(timer);
  }
}

/** Loads every source in parallel once the owned services are known. */
export function useFeed(
  ownedEntityRefs: readonly string[] | undefined,
  starredEntityRefs: readonly string[],
) {
  const { sources } = useApi(feedApiRef);
  const apis = useApiHolder();
  const [results, setResults] = useState<Record<string, SourceResult>>({});
  const running = useRef(new Map<string, AbortController>());
  const starred = useRef(starredEntityRefs);
  starred.current = starredEntityRefs;

  const start = useCallback(
    (source: FeedSource) => {
      if (!ownedEntityRefs) return;
      running.current.get(source.id)?.abort();
      const controller = new AbortController();
      running.current.set(source.id, controller);
      const finish = (result: SourceResult) => {
        if (running.current.get(source.id) === controller)
          setResults(current => ({ ...current, [source.id]: result }));
      };
      finish({ state: 'loading', entries: [] });
      loadSource(
        source,
        { apis, ownedEntityRefs, starredEntityRefs: starred.current },
        controller,
      ).then(
        entries => finish({ state: 'ready', entries }),
        () => finish({ state: 'error', entries: [] }),
      );
    },
    [apis, ownedEntityRefs],
  );

  useEffect(() => {
    const active = running.current;
    sources.forEach(start);
    return () => {
      active.forEach(controller => controller.abort());
      active.clear();
    };
  }, [sources, start]);

  const inState = (state: SourceState) =>
    sources.filter(({ id }) => (results[id]?.state ?? 'loading') === state);
  const failed = inState('error');
  return {
    entries: sources.flatMap(({ id }) => results[id]?.entries ?? []),
    loading: inState('loading'),
    failed,
    retry: () => failed.forEach(start),
  };
}
