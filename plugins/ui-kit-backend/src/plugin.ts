import {
  coreServices,
  createBackendPlugin,
} from '@backstage/backend-plugin-api';
import { HUB_PLUGIN_ID } from '@devex-kit/backstage-plugin-ui-kit-common';
import { createRouter } from './router';

export const hubPlugin = createBackendPlugin({
  pluginId: HUB_PLUGIN_ID,
  register(env) {
    env.registerInit({
      deps: {
        config: coreServices.rootConfig,
        httpRouter: coreServices.httpRouter,
        httpAuth: coreServices.httpAuth,
        logger: coreServices.logger,
      },
      async init({ httpRouter, ...services }) {
        httpRouter.use(createRouter(services));
      },
    });
  },
});
