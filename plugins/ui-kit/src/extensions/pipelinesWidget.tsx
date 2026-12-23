import { HomePageWidgetBlueprint } from '@backstage/plugin-home-react/alpha';
import { PipelinesSummary } from './pipelines-summary';
import { usePipelineRuns } from './pipelines-source';

export { PipelinesSummary };

const RecentPipelines = () => {
  const { runs, demo, state } = usePipelineRuns();
  if (state === 'loading') return <p role="status">Loading pipeline runs…</p>;
  if (state === 'error')
    return <p role="alert">Could not load pipeline runs.</p>;
  return (
    <>
      {demo && <small>Demo data</small>}
      <PipelinesSummary runs={runs} />
    </>
  );
};

export const pipelinesWidget = HomePageWidgetBlueprint.make({
  name: 'devex-kit-pipelines',
  params: {
    name: 'Devex-KitPipelines',
    title: 'Recent pipelines',
    description: 'Latest CI/CD runs with status',
    components: async () => ({
      Content: () => <RecentPipelines />,
    }),
  },
});
