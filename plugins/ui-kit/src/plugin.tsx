import {
  createFrontendPlugin,
  PageBlueprint,
} from '@backstage/frontend-plugin-api';
import { pipelinesWidget } from './blocks/pipelines-widget/pipelines-widget';

const pipelinesPage = PageBlueprint.make({
  name: 'pipelines',
  params: {
    path: '/ui-kit/pipelines',
    loader: async () => {
      const { CicdTable } = await import('./blocks/cicd-table/cicd-table');
      return (
        <div style={{ padding: 24 }}>
          <CicdTable />
        </div>
      );
    },
  },
});

const richPage = PageBlueprint.make({
  name: 'rich',
  params: {
    path: '/ui-kit/rich',
    loader: () =>
      import('./blocks/showcase/showcase').then(m => <m.RichShowcasePage />),
  },
});

/** Frontend plugin: CI/CD table, pipelines widget, and the rich-output showcase. */
export const uiKitPlugin = createFrontendPlugin({
  pluginId: 'ui-kit',
  extensions: [pipelinesPage, richPage, pipelinesWidget],
});
