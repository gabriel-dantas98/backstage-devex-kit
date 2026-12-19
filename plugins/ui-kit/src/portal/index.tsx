import { Navigate } from 'react-router-dom';
import {
  createFrontendModule,
  createRouteRef,
  PageBlueprint,
} from '@backstage/frontend-plugin-api';
import { EntityHeaderLayoutBlueprint } from '@backstage/plugin-catalog-react/alpha';
import { PlatformIcon } from '@devex-kit/backstage-plugin-ui-kit-react';

import './portal.css';

export { createDevexSignInPage, type DevexSignInOptions } from './signIn';
export { createDevexDemoPages } from './demo/routes';
export { devexNavigation } from './navigation';

export { devexPageFactories, portalFrame, decoratePage } from './native';

// Preserve the existing params-based API for hosts that replace page content.
export const devexPages = {
  home: {
    path: '/',
    noHeader: true,
    loader: () => import('./home').then(m => <m.PortalHome />),
  },
  catalog: {
    noHeader: true,
    loader: () => import('./catalog').then(m => <m.CatalogIndex />),
  },
  overview: {
    loader: () => import('./entity').then(m => <m.CatalogOverview />),
  },
};

export const devexEntityHeader = createFrontendModule({
  pluginId: 'catalog',
  extensions: [
    EntityHeaderLayoutBlueprint.make({
      name: 'devex',
      params: { loader: async () => (await import('./entity')).CatalogHeader },
    }),
  ],
});

// Optional dev routes. Hosts that already use Scaffolder keep their own /create.
export const devexStarterPages = createFrontendModule({
  pluginId: 'ui-kit',
  extensions: [
    PageBlueprint.make({
      name: 'create',
      params: {
        path: '/create',
        title: 'Create',
        routeRef: createRouteRef(),
        icon: <PlatformIcon name="plus" />,
        noHeader: true,
        loader: () => import('./create').then(m => <m.CreateComponent />),
      },
    }),
    PageBlueprint.make({
      name: 'home-alias',
      params: {
        path: '/home',
        noHeader: true,
        loader: async () => <Navigate to="/" replace />,
      },
    }),
  ],
});
