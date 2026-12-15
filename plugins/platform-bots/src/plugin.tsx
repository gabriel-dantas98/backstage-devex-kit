import {
  createFrontendPlugin,
  createRouteRef,
  PageBlueprint,
} from '@backstage/frontend-plugin-api';

const root = createRouteRef();
const botsPage = PageBlueprint.make({
  params: {
    path: '/platform-bots',
    routeRef: root,
    title: 'Platform Bots',
    icon: (
      <svg
        aria-hidden="true"
        width="20"
        height="20"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
      >
        <rect x="3" y="6" width="18" height="14" rx="4" />
        <path d="M12 2v4M8 11v4m8-4v4" />
      </svg>
    ),
    noHeader: true,
    loader: () => import('./components/BotsPage').then(m => <m.BotsPage />),
  },
});

export const platformBotsPlugin = createFrontendPlugin({
  pluginId: 'platform-bots',
  routes: { root },
  extensions: [botsPage],
});
