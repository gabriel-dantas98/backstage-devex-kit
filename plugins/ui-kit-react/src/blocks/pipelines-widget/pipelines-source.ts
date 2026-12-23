import type { PipelineRun } from '../cicd-table/cicd-table';
import { mockPipelineRuns } from '../cicd-table/mock-pipelines';

export interface PipelineRunsState {
  runs: PipelineRun[];
  demo: boolean;
  state: 'ready' | 'loading' | 'error';
}

/** Sample data. Edit this copied file to read runs from your CI provider. */
export const usePipelineRuns = (): PipelineRunsState => ({
  runs: mockPipelineRuns,
  demo: true,
  state: 'ready',
});
