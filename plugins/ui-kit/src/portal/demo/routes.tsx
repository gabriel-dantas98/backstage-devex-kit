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
export const devexDemoPages = createFrontendModule({
  pluginId: 'ui-kit',
  featureFlags: [{ name: 'devex-reports' }],
  extensions: [
    page('search', 'Search', 'search', () =>
      import('../catalog').then(m => <m.CatalogIndex section="search" />),
    ),
    page('api-docs', 'APIs', 'code', () =>
      import('../catalog').then(m => <m.CatalogIndex section="apis" />),
    ),
    page('docs', 'Docs', 'book', () =>
      import('./discover').then(m => <m.Docs />),
    ),
    page('explore', 'Explore', 'globe', () =>
      import('./discover').then(m => <m.Explore />),
    ),
    page('tech-radar', 'Tech Radar', 'activity', () =>
      import('./radar').then(m => <m.Radar />),
    ),
    page('visualizer', 'Visualizer', 'network', () =>
      import('./visualizer').then(m => <m.Visualizer />),
    ),
    page('notifications', 'Notifications', 'bell', () =>
      import('./preferences').then(m => <m.Notifications />),
    ),
    page('settings', 'Settings', 'settings', () =>
      import('./preferences').then(m => <m.Settings />),
    ),
    page('compare', 'Compare', 'columns', () =>
      import('./compare').then(m => <m.Compare />),
    ),
  ],
});
