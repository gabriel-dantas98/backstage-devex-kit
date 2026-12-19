import { localRadar } from './localRadar';
import { testNotifications } from './testNotifications';
import { createBackend } from '@backstage/backend-defaults';
import { provideStaticCatalogModel } from '@backstage/plugin-catalog-node/alpha';
import { scaffolderCatalogModelLayer } from '@backstage/plugin-scaffolder-common/alpha';

const backend = createBackend();
backend.add(import('@backstage/plugin-notifications-backend'));
backend.add(import('@backstage/plugin-signals-backend'));
backend.add(testNotifications);
backend.add(import('@backstage/plugin-scaffolder-backend'));
backend.add(import('@backstage/plugin-user-settings-backend'));
backend.add(import('@backstage-community/plugin-explore-backend'));
backend.add(
  process.env.DEVEX_RADAR_URL
    ? import('@backstage-community/plugin-tech-radar-backend')
    : localRadar,
);
backend.add(import('@backstage/plugin-auth-backend'));
backend.add(import('@backstage/plugin-auth-backend-module-guest-provider'));

backend.add(import('@backstage/plugin-catalog-backend'));
backend.add(import('@backstage/plugin-techdocs-backend'));
backend.add(import('@backstage/plugin-search-backend'));
backend.add(import('@backstage/plugin-search-backend-module-catalog'));
backend.add(import('@backstage/plugin-search-backend-module-techdocs'));
backend.add(
  provideStaticCatalogModel({ layers: [scaffolderCatalogModelLayer] }),
);
backend.add(import('@backstage/plugin-permission-backend'));
backend.add(
  import('@backstage/plugin-permission-backend-module-allow-all-policy'),
);

// Present only after `yarn dev:cluster up` sources .dev-cluster/backstage.env.
// Without it the kubernetes backend refuses to start (the config key is required).
if (process.env.K8S_CLUSTER_URL) {
  backend.add(import('@backstage/plugin-kubernetes-backend'));
}

backend.add(import('@devex-kit/backstage-plugin-ui-kit-backend'));
backend.add(import('../src'));
backend.start();
