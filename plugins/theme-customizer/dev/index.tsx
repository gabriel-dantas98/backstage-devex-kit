import bots from '@devex-kit/backstage-plugin-platform-bots';
import { createApp } from '@backstage/frontend-defaults';
import { createFrontendModule } from '@backstage/frontend-plugin-api';
import { createRoot } from 'react-dom/client';
import homePlugin from '@backstage/plugin-home/alpha';
import authPlugin from '@backstage/plugin-auth';
import catalogPlugin from '@backstage/plugin-catalog/alpha';
import uiKitPlugin, {
  devexNavigation,
  devexPages,
  devexEntityHeader,
  devexStarterPages,
} from '@devex-kit/backstage-plugin-ui-kit';
import { FeedSourceBlueprint } from '@devex-kit/backstage-plugin-ui-kit-react';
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

// One extension adds a source to Developer home. UI Kit is not edited.
const sampleNews = createFrontendModule({
  pluginId: 'ui-kit',
  extensions: [
    FeedSourceBlueprint.make({
      name: 'sample-news',
      params: {
        source: {
          id: 'sample-news',
          title: 'Platform team',
          load: async () => ({
            demo: true,
            items: [
              {
                id: 'node-24',
                title: 'Node 22 leaves internal support in January',
                audience: { type: 'everyone' },
                tone: 'info',
                occurredAt: '2026-12-08T12:00:00Z',
                action: {
                  label: 'Read more',
                  href: 'https://nodejs.org/en/about/previous-releases',
                },
              },
            ],
          }),
        },
      },
    }),
  ],
});

const app = createApp({
  features: [
    plugin,
    uiKitPlugin,
    sampleNews,
    home,
    catalog,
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
