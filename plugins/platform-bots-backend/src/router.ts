import express from 'express';
import type { LoggerService } from '@backstage/backend-plugin-api';
import { InputError } from '@backstage/errors';
import type { CreateBotInput } from '@devex-kit/backstage-plugin-platform-bots-common';
import type { BotsProvider } from './provider';
import { PlatformBotsStore } from './store';

export interface RouterOptions {
  logger: LoggerService;
  /** Runtime. Defaults to the in-memory mock. Swap for a KagentProvider later. */
  provider?: BotsProvider;
  /** @deprecated Pass `provider`. Still accepted so callers keep working. */
  store?: BotsProvider;
}

const asRecord = (value: unknown): Record<string, unknown> => {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    throw new InputError('JSON inválido.');
  }
  return value as Record<string, unknown>;
};

const idOf = (value: string | string[] | undefined, label: string): string => {
  if (typeof value !== 'string' || value.length === 0) {
    throw new InputError(`${label} ausente.`);
  }
  return value;
};

/** Dev routes. The provider is the mock store until a KagentProvider exists. */
export async function createRouter(
  options: RouterOptions,
): Promise<express.Router> {
  const { logger } = options;
  const store = options.provider ?? options.store ?? new PlatformBotsStore();
  const router = express.Router();
  router.use(express.json());

  router.get('/health', (_req, res) => {
    res.json({ status: 'ok' });
  });

  router.get('/bots', (_req, res) => {
    res.json(store.listWorkspace());
  });

  router.post('/bots', (req, res) => {
    const body = asRecord(req.body);
    const input: CreateBotInput = {
      name: String(body.name ?? ''),
      role: String(body.role ?? ''),
      instructions: String(body.instructions ?? ''),
      model: String(body.model ?? ''),
      toolIds: Array.isArray(body.toolIds) ? body.toolIds.map(String) : [],
    };
    const bot = store.createBot(input);
    logger.info(`Created bot ${bot.id}`);
    res.status(201).json(bot);
  });

  router.get('/bots/:id', (req, res) => {
    const bot = store.getBot(idOf(req.params.id, 'Bot'));
    logger.debug(`Returning bot ${bot.id}`);
    res.json(bot);
  });

  router.post('/bots/:id/read', (req, res) => {
    res.json(store.markRead(idOf(req.params.id, 'Bot')));
  });

  router.get('/bots/:id/messages', (req, res) => {
    res.json(store.listMessages(idOf(req.params.id, 'Bot')));
  });

  router.post('/bots/:id/messages', (req, res) => {
    const body = asRecord(req.body);
    const sent = store.sendMessage(
      idOf(req.params.id, 'Bot'),
      body.text,
      body.attachments,
    );
    res.status(201).json(sent);
  });

  router.post('/bots/:id/messages/:messageId/reactions', (req, res) => {
    const body = asRecord(req.body);
    const message = store.toggleReaction(
      idOf(req.params.id, 'Bot'),
      idOf(req.params.messageId, 'Mensagem'),
      body.emoji,
    );
    res.json(message);
  });

  router.get('/bots/:id/memory', (req, res) => {
    const query = typeof req.query.q === 'string' ? req.query.q : undefined;
    res.json(store.listMemory(idOf(req.params.id, 'Bot'), query));
  });

  router.delete('/bots/:id/memory/:memoryId', (req, res) => {
    store.deleteMemory(
      idOf(req.params.id, 'Bot'),
      idOf(req.params.memoryId, 'Memória'),
    );
    res.status(204).end();
  });

  router.get('/bots/:id/routines', (req, res) => {
    res.json(store.listRoutines(idOf(req.params.id, 'Bot')));
  });

  router.patch('/bots/:id/routines/:routineId', (req, res) => {
    const body = asRecord(req.body);
    const routine = store.setRoutineEnabled(
      idOf(req.params.id, 'Bot'),
      idOf(req.params.routineId, 'Rotina'),
      body.enabled,
    );
    res.json(routine);
  });

  router.get('/bots/:id/connections', (req, res) => {
    res.json(store.listConnections(idOf(req.params.id, 'Bot')));
  });

  return router;
}
