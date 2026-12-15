import {
  coreServices,
  createBackendPlugin,
} from '@backstage/backend-plugin-api';
import { PLATFORM_BOTS_PLUGIN_ID } from '@devex-kit/backstage-plugin-platform-bots-common';
import { createRouter } from './router';

export const platformBotsPlugin = createBackendPlugin({
  pluginId: PLATFORM_BOTS_PLUGIN_ID,
  register(env) {
    env.registerInit({
      deps: {
        httpRouter: coreServices.httpRouter,
        logger: coreServices.logger,
      },
      async init({ httpRouter, logger }) {
        httpRouter.use(await createRouter({ logger }));
        httpRouter.addAuthPolicy({ path: '/health', allow: 'unauthenticated' });
        httpRouter.addAuthPolicy({
          path: '/media/:name',
          allow: 'unauthenticated',
        });
      },
    });
  },
});
