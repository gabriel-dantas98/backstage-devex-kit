import { createApp } from '@backstage/frontend-defaults';
import { createRoot } from 'react-dom/client';
import homePlugin from '@backstage/plugin-home/alpha';
import authPlugin from '@backstage/plugin-auth';
import plugin from '../src';
import themeCustomizerPlugin from '@devex-kit/backstage-plugin-theme-customizer';

// eslint-disable-next-line @backstage/no-ui-css-imports-in-non-frontend
import '@backstage/ui/css/styles.css';

const app = createApp({
  features: [plugin, themeCustomizerPlugin, homePlugin, authPlugin],
});

const container = document.getElementById('root');
createRoot(container!).render(app.createRoot());
