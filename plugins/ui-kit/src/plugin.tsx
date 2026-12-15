import {
  createFrontendPlugin,
  PageBlueprint,
} from '@backstage/frontend-plugin-api';
import { pipelinesWidget } from './extensions/pipelinesWidget';

const pipelinesPage = PageBlueprint.make({
  name: 'pipelines',
  params: {
    path: '/ui-kit/pipelines',
    loader: async () => {
      const { CicdTable } = await import(
        '@devex-kit/backstage-plugin-ui-kit-react'
      );
      return (
        <div style={{ padding: 24 }}>
          <CicdTable />
        </div>
      );
    },
  },
});

/** Frontend plugin: demo page for the CI/CD table + the pipelines home widget. */
export const uiKitPlugin = createFrontendPlugin({
  pluginId: 'ui-kit',
  extensions: [pipelinesPage, pipelinesWidget],
});
