import { createApp } from '@backstage/frontend-defaults';
import { createRoot } from 'react-dom/client';
import authPlugin from '@backstage/plugin-auth';
import catalogPlugin from '@backstage/plugin-catalog/alpha';
import kubernetesPlugin from '@backstage/plugin-kubernetes/alpha';
import plugin from '../src';

// eslint-disable-next-line @backstage/no-ui-css-imports-in-non-frontend
import '@backstage/ui/css/styles.css';

const app = createApp({
  features: [plugin, authPlugin, catalogPlugin, kubernetesPlugin],
});

const container = document.getElementById('root');
createRoot(container!).render(app.createRoot());
