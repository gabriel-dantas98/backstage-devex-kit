import scaffolder from '@backstage/plugin-scaffolder/alpha';
import settings from '@backstage/plugin-user-settings/alpha';
import apiDocs from '@backstage/plugin-api-docs/alpha';
import org from '@backstage/plugin-org/alpha';
import catalogImport from '@backstage/plugin-catalog-import/alpha';
import explore from '@backstage-community/plugin-explore/alpha';
import radar from '@backstage-community/plugin-tech-radar/alpha';
import { techRadarApiRef } from '@backstage-community/plugin-tech-radar';
import { TechRadarLoaderResponseParser } from '@backstage-community/plugin-tech-radar-common';
import {
  SubPageBlueprint,
  createFrontendModule,
  coreApis,
} from '@backstage/frontend-plugin-api';
import { SignInPage } from '@backstage/core-components';
import './guest.css';
import notifications from '@backstage/plugin-notifications/alpha';
import signals from '@backstage/plugin-signals/alpha';
import {
  techDocsTextSizeAddonModule,
  techDocsExpandableNavigationAddonModule,
  techDocsLightBoxAddonModule,
} from '@backstage/plugin-techdocs-module-addons-contrib/alpha';
import { NotificationPreferences } from './NotificationPreferences';
import bots from '@devex-kit/backstage-plugin-platform-bots';
import { createApp } from '@backstage/frontend-defaults';
import { createRoot } from 'react-dom/client';
import homePlugin from '@backstage/plugin-home/alpha';
import authPlugin from '@backstage/plugin-auth';
import techdocsPlugin from '@backstage/plugin-techdocs/alpha';
import searchPlugin from '@backstage/plugin-search/alpha';
import catalogPlugin from '@backstage/plugin-catalog/alpha';
import uiKitPlugin, {
  createDevexDemoPages,
  createDevexSignInPage,
  devexNavigation,
  devexPageFactories,
  devexEntityHeader,
  portalFrame,
} from '@devex-kit/backstage-plugin-ui-kit';
import plugin from '../src';

// eslint-disable-next-line @backstage/no-ui-css-imports-in-non-frontend
import '@backstage/ui/css/styles.css';

const home = homePlugin.withOverrides({
  extensions: [
    homePlugin
      .getExtension('page:home')
      .override({ factory: devexPageFactories.home }),
  ],
});
const catalog = catalogPlugin.withOverrides({
  extensions: [
    catalogPlugin
      .getExtension('page:catalog/entity')
      .override({ params: { noHeader: true } }),
    catalogPlugin
      .getExtension('page:catalog')
      .override({ factory: devexPageFactories.catalog }),
    catalogPlugin
      .getExtension('entity-content:catalog/overview')
      .override({ factory: devexPageFactories.overview }),
  ],
});

const app = createApp({
  features: [
    plugin,
    uiKitPlugin,
    home,
    catalog,
    searchPlugin,
    techdocsPlugin,
    techDocsTextSizeAddonModule,
    techDocsExpandableNavigationAddonModule,
    techDocsLightBoxAddonModule,
    notifications,
    signals,
    createDevexDemoPages(),
    catalogImport,
    org,
    radar.withOverrides({
      extensions: [
        radar.getExtension('page:tech-radar').override({
          factory: portalFrame({
            title: 'Tech Radar',
            icon: 'activity',
            description: 'Track technology decisions and their history.',
          }),
        }),
        radar.getExtension('api:tech-radar').override({
          params: define =>
            define({
              api: techRadarApiRef,
              deps: { client: coreApis.fetch, discovery: coreApis.discovery },
              factory: ({ client, discovery }) => ({
                async load() {
                  const base = await discovery.getBaseUrl('tech-radar');
                  const r = await client.fetch(`${base}/data`);
                  if (!r.ok) throw new Error(`Radar unavailable (${r.status})`);
                  return TechRadarLoaderResponseParser.parse(await r.json());
                },
              }),
            }),
        }),
      ],
    }),
    settings.withOverrides({
      extensions: [
        settings.getExtension('page:user-settings').override({
          factory: portalFrame({
            title: 'Settings',
            icon: 'settings',
            description: 'Manage your account and portal preferences.',
            action: { to: '/theme-customizer', title: 'Edit theme' },
          }),
        }),
      ],
    }),
    explore.withOverrides({
      extensions: [
        explore.getExtension('page:explore').override({
          factory: portalFrame({
            title: 'Explore',
            icon: 'globe',
            description: 'Discover domains, teams and tools.',
          }),
        }),
      ],
    }),
    apiDocs.withOverrides({
      extensions: [
        apiDocs.getExtension('page:api-docs').override({
          factory: portalFrame({
            title: 'APIs',
            icon: 'code',
            description: 'Browse definitions and find API owners.',
          }),
        }),
      ],
    }),
    scaffolder.withOverrides({
      extensions: [
        scaffolder.getExtension('page:scaffolder').override({
          factory: portalFrame({
            title: 'Create component',
            icon: 'plus',
            description:
              'Choose a template, register an existing component or check task progress.',
            action: { to: '/draft', title: 'Download YAML' },
          }),
        }),
      ],
    }),
    createFrontendModule({
      pluginId: 'user-settings',
      extensions: [
        SubPageBlueprint.make({
          name: 'notifications',
          params: {
            path: 'notifications',
            title: 'Notifications',
            loader: async () => (
              <div className="hub-shell dx-portal-page">
                <NotificationPreferences />
              </div>
            ),
          },
        }),
      ],
    }),
    devexNavigation,
    devexEntityHeader,
    createDevexSignInPage({
      brand: 'DevEx Kit',
      heading: 'Welcome to DevEx Kit',
      description: 'Explore the developer portal with a shared guest account.',
      signIn: props => (
        <div className="dx-demo-guest">
          <SignInPage {...props} providers={['guest']} />
        </div>
      ),
      help: (
        <>
          <details>
            <summary>First time here?</summary>
            <p>
              Choose Enter to open the demo. No password is required. Other
              guests share this account, so keep private data out of the demo.
            </p>
            <p>
              Find payments-api in Catalog, then open its documentation in Docs.
              Use Compare to explore the same routes in Backstage.
            </p>
          </details>
          <a
            href="https://backstage.io/docs/getting-started/"
            target="_blank"
            rel="noopener noreferrer"
          >
            Backstage guide ↗
          </a>
        </>
      ),
    }),
    authPlugin,
    bots,
  ],
  bindRoutes({ bind }) {
    bind(catalogPlugin.externalRoutes, {
      createComponent: scaffolder.routes.root,
      viewTechDoc: techdocsPlugin.routes.docRoot,
      createFromTemplate: scaffolder.routes.selectedTemplate,
    });
    bind(scaffolder.externalRoutes, {
      registerComponent: catalogImport.routes.importPage,
      viewTechDoc: techdocsPlugin.routes.docRoot,
    });
    bind(apiDocs.externalRoutes, {
      registerApi: catalogImport.routes.importPage,
    });
    bind(org.externalRoutes, {
      catalogIndex: catalogPlugin.routes.catalogIndex,
    });
    bind(uiKitPlugin.externalRoutes, { bots: bots.routes.root });
  },
});

const container = document.getElementById('root');
createRoot(container!).render(app.createRoot());
