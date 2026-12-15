import { HomePageWidgetBlueprint } from '@backstage/plugin-home-react/alpha';
import { PipelinesSummary } from './pipelines-summary';

export { PipelinesSummary };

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
