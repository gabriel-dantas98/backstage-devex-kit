import { ApiBlueprint } from '@backstage/frontend-plugin-api';
import {
  mockPipelineRuns,
  pipelinesApiRef,
} from '@devex-kit/backstage-plugin-ui-kit-react';

/** Sample data until the host overrides `api:ui-kit/pipelines`. */
export const pipelinesApi = ApiBlueprint.make({
  name: 'pipelines',
  params: defineParams =>
    defineParams({
      api: pipelinesApiRef,
      deps: {},
      factory: () => ({
        listRuns: async () => ({ runs: mockPipelineRuns, demo: true }),
      }),
    }),
});
