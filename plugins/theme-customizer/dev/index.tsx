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
  devexPages,
  devexEntityHeader,
  devexStarterPages,
} from '@devex-kit/backstage-plugin-ui-kit';
import plugin from '../src';

// eslint-disable-next-line @backstage/no-ui-css-imports-in-non-frontend
import '@backstage/ui/css/styles.css';

const home = homePlugin.withOverrides({
  extensions: [
    homePlugin.getExtension('page:home').override({ params: devexPages.home }),
  ],
});
const catalog = catalogPlugin.withOverrides({
  extensions: [
    catalogPlugin
      .getExtension('page:catalog/entity')
      .override({ params: { noHeader: true } }),
    catalogPlugin
      .getExtension('page:catalog')
      .override({ params: devexPages.catalog }),
    catalogPlugin
      .getExtension('entity-content:catalog/overview')
      .override({ params: devexPages.overview }),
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
    createDevexDemoPages(<NotificationPreferences />),
    devexNavigation,
    devexEntityHeader,
    devexStarterPages,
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
    bind(uiKitPlugin.externalRoutes, { bots: bots.routes.root });
  },
});

const container = document.getElementById('root');
createRoot(container!).render(app.createRoot());
