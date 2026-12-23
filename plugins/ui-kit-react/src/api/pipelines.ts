import { useCallback, useEffect, useState } from 'react';
import { createApiRef, useApi } from '@backstage/frontend-plugin-api';
import type { PipelineRun } from '../blocks/cicd-table/pipelines';

export interface PipelineRunsResult {
  runs: PipelineRun[];
  /** Set only by sample implementations. Screens then show "Demo data". */
  demo?: boolean;
}

/** Hosts replace this API to connect their CI provider. */
export interface PipelinesApi {
  /** Recent runs the signed-in user may read, newest first. */
  listRuns(options: { signal: AbortSignal }): Promise<PipelineRunsResult>;
}

export const pipelinesApiRef = createApiRef<PipelinesApi>().with({
  id: 'plugin.ui-kit.pipelines',
  pluginId: 'ui-kit',
});

export interface PipelineRunsState extends Required<PipelineRunsResult> {
  state: 'ready' | 'loading' | 'error';
  retry: () => void;
}

const empty = { runs: [], demo: false };

export function usePipelineRuns(): PipelineRunsState {
  const api = useApi(pipelinesApiRef);
  const [attempt, setAttempt] = useState(0);
  const [result, setResult] = useState<Omit<PipelineRunsState, 'retry'>>({
    ...empty,
    state: 'loading',
  });
  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    setResult({ ...empty, state: 'loading' });
    // The async wrapper also catches an implementation that throws synchronously.
    (async () => api.listRuns({ signal }))().then(
      ({ runs, demo = false }) => {
        if (!signal.aborted) setResult({ runs, demo, state: 'ready' });
      },
      () => {
        if (!signal.aborted) setResult({ ...empty, state: 'error' });
      },
    );
    return () => controller.abort();
  }, [api, attempt]);
  const retry = useCallback(() => setAttempt(value => value + 1), []);
  return { ...result, retry };
}
