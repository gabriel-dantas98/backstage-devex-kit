import {
  createFrontendPlugin,
  PageBlueprint,
} from '@backstage/frontend-plugin-api';
import { pipelinesWidget } from './blocks/pipelines-widget/pipelines-widget';
import { ThemeShowcase } from './theme/components/theme-showcase';

const themeShowcasePage = PageBlueprint.make({
  name: 'theme',
  params: {
    path: '/ui-kit/theme',
    title: 'Theme controls',
    loader: async () => <ThemeShowcase />,
  },
});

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

/** Frontend plugin: demo page for the CI/CD table + the pipelines home widget. */
export const uiKitPlugin = createFrontendPlugin({
  pluginId: 'ui-kit',
  extensions: [pipelinesPage, themeShowcasePage, pipelinesWidget],
});
