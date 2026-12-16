import bots from '@devex-kit/backstage-plugin-platform-bots';
import { createApp } from '@backstage/frontend-defaults';
import { createRoot } from 'react-dom/client';
import homePlugin from '@backstage/plugin-home/alpha';
import authPlugin from '@backstage/plugin-auth';
import uiKitPlugin from '@devex-kit/backstage-plugin-ui-kit';
import plugin from '../src';

// eslint-disable-next-line @backstage/no-ui-css-imports-in-non-frontend
import '@backstage/ui/css/styles.css';

const app = createApp({
  features: [plugin, uiKitPlugin, homePlugin, authPlugin, bots],
  bindRoutes({ bind }) {
    bind(uiKitPlugin.externalRoutes, { bots: bots.routes.root });
  },
});

const container = document.getElementById('root');
createRoot(container!).render(app.createRoot());
