import {
  createFrontendPlugin,
  PageBlueprint,
} from '@backstage/frontend-plugin-api';

const botsPage = PageBlueprint.make({
  params: {
    path: '/platform-bots',
    loader: () => import('./components/BotsPage').then(m => <m.BotsPage />),
  },
});

export const platformBotsPlugin = createFrontendPlugin({
  pluginId: 'platform-bots',
  extensions: [botsPage],
});
