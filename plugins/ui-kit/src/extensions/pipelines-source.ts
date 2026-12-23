import {
  mockPipelineRuns,
  type PipelineRun,
} from '@devex-kit/backstage-plugin-ui-kit-react';

// The copyable registry item supplies its own source at this relative path.
export const usePipelineRuns = (): {
  runs: PipelineRun[];
  demo: boolean;
  state: 'ready' | 'loading' | 'error';
} => ({ runs: mockPipelineRuns, demo: true, state: 'ready' });
