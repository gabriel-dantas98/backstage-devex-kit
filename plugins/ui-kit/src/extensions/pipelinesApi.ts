import { ApiBlueprint } from '@backstage/frontend-plugin-api';
import {
  mockPipelineRuns,
  pipelinesApiRef,
  type PipelineRun,
} from '@devex-kit/backstage-plugin-ui-kit-react';

// The table's own samples stay unchanged. These two belong to a catalog service.
const serviceRuns = ['2026-12-07T17:40:00Z', '2026-12-07T16:15:00Z'].map(
  (startedAt, index): PipelineRun => ({
    id: `payments-${2 - index}`,
    pipeline: 'payments / build-and-test',
    branch: 'main',
    commit: 'e4f5a6b',
    actor: 'eva',
    status: 'failed',
    evidence: 'RetryPolicyTest · Expected 3 attempts, received 5',
    durationSec: 204,
    startedAt,
    entityRef: 'component:default/payments-api',
  }),
);

/** Sample data until the host overrides `api:ui-kit/pipelines`. */
export const pipelinesApi = ApiBlueprint.make({
  name: 'pipelines',
  params: defineParams =>
    defineParams({
      api: pipelinesApiRef,
      deps: {},
      factory: () => ({
        listRuns: async () => ({
          runs: [...mockPipelineRuns, ...serviceRuns],
          demo: true,
        }),
      }),
    }),
});
