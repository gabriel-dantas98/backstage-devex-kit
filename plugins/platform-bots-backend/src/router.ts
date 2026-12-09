import express from 'express';
import type { LoggerService } from '@backstage/backend-plugin-api';
import { NotFoundError } from '@backstage/errors';
import type {
  ListBotsResponse,
  PlatformBot,
} from '@devex-kit/backstage-plugin-platform-bots-common';

const seedBots = (): PlatformBot[] => [
  {
    id: 'deploy-bot',
    name: 'Deploy bot',
    description: 'Promotes builds between environments',
    status: 'active',
    lastRunAt: '2026-12-08T10:00:00Z',
  },
  {
    id: 'cost-bot',
    name: 'Cost bot',
    description: 'Weekly cloud cost digest',
    status: 'paused',
  },
  {
    id: 'drift-bot',
    name: 'Drift bot',
    description: 'Detects IaC drift',
    status: 'error',
    lastRunAt: '2026-12-07T22:10:00Z',
  },
];

export interface RouterOptions {
  logger: LoggerService;
  bots?: PlatformBot[];
}

/** Skeleton router: in-memory bots. Replace with a database + real bot runtime. */
export async function createRouter(
  options: RouterOptions,
): Promise<express.Router> {
  const { logger } = options;
  const bots = options.bots ?? seedBots();
  const router = express.Router();
  router.use(express.json());

  router.get('/health', (_req, res) => {
    res.json({ status: 'ok' });
  });

  router.get('/bots', (_req, res) => {
    const body: ListBotsResponse = { items: bots };
    res.json(body);
  });

  router.get('/bots/:id', (req, res) => {
    const bot = bots.find(b => b.id === req.params.id);
    if (!bot) {
      throw new NotFoundError(`Bot ${req.params.id} not found`);
    }
    logger.debug(`Returning bot ${bot.id}`);
    res.json(bot);
  });

  return router;
}
