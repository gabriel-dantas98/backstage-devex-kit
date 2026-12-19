import {
  coreServices,
  createBackendPlugin,
} from '@backstage/backend-plugin-api';
import { notificationService } from '@backstage/plugin-notifications-node';
import { Router } from 'express';

// Only in the development host. Neither payload nor recipient comes from the request.
export const testNotifications = createBackendPlugin({
  pluginId: 'devex-demo',
  register(env) {
    env.registerInit({
      deps: {
        httpRouter: coreServices.httpRouter,
        httpAuth: coreServices.httpAuth,
        notifications: notificationService,
      },
      async init({ httpRouter, httpAuth, notifications }) {
        const router = Router();
        router.post('/test-notification', async (req, res, next) => {
          try {
            const credentials = await httpAuth.credentials(req, {
              allow: ['user'],
            });
            await notifications.send({
              recipients: {
                type: 'entity',
                entityRef: credentials.principal.userEntityRef,
              },
              payload: {
                title: 'DevEx Kit test notification',
                topic: 'demo',
                description: 'Sent from your notification settings.',
                link: '/settings/notifications',
                severity: 'normal',
              },
            });
            res.status(204).end();
          } catch (error) {
            next(error);
          }
        });
        httpRouter.use(router);
      },
    });
  },
});
