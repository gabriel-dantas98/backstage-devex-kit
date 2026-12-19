import bots from '@devex-kit/backstage-plugin-platform-bots';
import { createApp } from '@backstage/frontend-defaults';
import { createRoot } from 'react-dom/client';
import homePlugin from '@backstage/plugin-home/alpha';
import authPlugin from '@backstage/plugin-auth';
import catalogPlugin from '@backstage/plugin-catalog/alpha';
import uiKitPlugin, {
  devexDemoPages,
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
    devexDemoPages,
    devexNavigation,
    devexEntityHeader,
    devexStarterPages,
    authPlugin,
    bots,
  ],
  bindRoutes({ bind }) {
    bind(uiKitPlugin.externalRoutes, { bots: bots.routes.root });
  },
});

const container = document.getElementById('root');
createRoot(container!).render(app.createRoot());
