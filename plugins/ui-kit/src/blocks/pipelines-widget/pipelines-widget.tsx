import { HomePageWidgetBlueprint } from '@backstage/plugin-home-react/alpha';
import { Flex, Text } from '@backstage/ui';
import {
  StatusBadge,
  formatDuration,
  type PipelineRun,
} from '../cicd-table/cicd-table';
import { mockPipelineRuns } from '../cicd-table/mock-pipelines';

/** Body only: the home plugin already wraps widgets in a titled card. */
export const PipelinesSummary = ({
  runs = mockPipelineRuns,
  limit = 4,
}: {
  runs?: PipelineRun[];
  limit?: number;
}) => {
  const failed = runs.filter(r => r.status === 'failed').length;
  return (
    <Flex direction="column" gap="2">
      <Text color={failed ? 'danger' : 'success'} variant="body-small">
        {failed ? `${failed} failed` : 'All green'}
      </Text>
      {runs.slice(0, limit).map(run => (
        <Flex key={run.id} justify="between" align="center">
          <Text variant="body-medium">{run.pipeline}</Text>
          <Flex gap="2" align="center">
            <Text variant="body-small" color="secondary">
              {formatDuration(run.durationSec)}
            </Text>
            <StatusBadge status={run.status} />
          </Flex>
        </Flex>
      ))}
    </Flex>
  );
};

/** Add to a home frontend module: createFrontendModule({ pluginId: 'home', extensions: [pipelinesWidget] }) */
export const pipelinesWidget = HomePageWidgetBlueprint.make({
  name: 'devex-kit-pipelines',
  params: {
    name: 'Devex-KitPipelines',
    title: 'Recent pipelines',
    description: 'Latest CI/CD runs with status (mock data by default)',
    components: async () => ({
      Content: () => <PipelinesSummary />,
    }),
  },
});
