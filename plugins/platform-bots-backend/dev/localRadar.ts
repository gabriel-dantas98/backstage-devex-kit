import { readFile } from 'node:fs/promises';
import {
  coreServices,
  createBackendPlugin,
} from '@backstage/backend-plugin-api';
import { TechRadarLoaderResponseParser } from '@backstage-community/plugin-tech-radar-common';
import { Router } from 'express';

// Same contract as the community plugin, with a versioned local source for offline development.
export const localRadar = createBackendPlugin({
  pluginId: 'tech-radar',
  register(env) {
    env.registerInit({
      deps: { httpRouter: coreServices.httpRouter },
      async init({ httpRouter }) {
        const router = Router();
        router.get('/data', async (_req, res, next) => {
          try {
            const source = await readFile('../../dev/radar.json', 'utf8');
            res.json(TechRadarLoaderResponseParser.parse(JSON.parse(source)));
          } catch (error) {
            next(error);
          }
        });
        httpRouter.use(router);
      },
    });
  },
});
