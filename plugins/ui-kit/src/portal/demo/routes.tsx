import { Navigate, useLocation } from 'react-router-dom';
import {
  createFrontendModule,
  createRouteRef,
  PageBlueprint,
} from '@backstage/frontend-plugin-api';
import {
  PlatformIcon,
  type PlatformIconName,
} from '@devex-kit/backstage-plugin-ui-kit-react';
import type { ReactElement } from 'react';

function HomeAlias() {
  const { search, hash } = useLocation();
  return <Navigate to={{ pathname: '/', search, hash }} replace />;
}
function page(
  name: string,
  title: string,
  icon: PlatformIconName,
  loader: () => Promise<ReactElement>,
) {
  return PageBlueprint.make({
    name,
    params: {
      path: `/${name}`,
      title,
      icon: <PlatformIcon name={icon} />,
      routeRef: createRouteRef(),
      noHeader: true,
      loader,
    },
  });
}

// Only the integrated demo opts in. Installed plugins keep their own pages.
export function createDevexDemoPages() {
  return createFrontendModule({
    pluginId: 'ui-kit',
    featureFlags: [{ name: 'devex-reports' }],
    extensions: [
      PageBlueprint.make({
        name: 'home-alias',
        params: {
          path: '/home',
          noHeader: true,
          loader: async () => <HomeAlias />,
        },
      }),
      page('visualizer', 'Visualizer', 'network', () =>
        import('./visualizer').then(m => <m.Visualizer />),
      ),
      page('draft', 'YAML draft', 'code', () =>
        import('../create').then(m => <m.CreateComponent />),
      ),
      page('compare', 'Compare', 'columns', () =>
        import('./compare').then(m => <m.Compare />),
      ),
    ],
  });
}
