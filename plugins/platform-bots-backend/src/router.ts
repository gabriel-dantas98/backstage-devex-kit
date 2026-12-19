import express from 'express';
import type { LoggerService } from '@backstage/backend-plugin-api';
import { InputError } from '@backstage/errors';
import {
  isBotAvatarPresetId,
  isReactionEmoji,
  type BotAttachmentInput,
  type BotAvatarPresetId,
  type CreateBotInput,
  type UiActionInput,
} from '@devex-kit/backstage-plugin-platform-bots-common';
import type { NextFunction, Request, Response } from 'express';
import { sendMedia } from './media';
import {
  createK8sGet,
  loadKagentStatus,
  readDevCluster,
  unconfiguredKagentStatus,
  type ConfigSlice,
  type K8sGet,
} from './kagentCluster';
import type { BotsProvider } from './provider';
import { clusterProvider } from './clusterProvider';
import { PlatformBotsStore } from './store';

export interface RouterOptions {
  logger: LoggerService;
  /** Explicit host runtime for custom integrations. */
  provider?: BotsProvider;
  /** @deprecated Pass `provider`. Still accepted so callers keep working. */
  store?: BotsProvider;
  /** App config. Absent in unit tests; the dev backend passes rootConfig. */
  config?: ConfigSlice;
  /** Kubernetes GET. Tests inject this. Default uses the dev cluster token. */
  k8sGet?: K8sGet;
  agentFetch?: typeof fetch;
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

const parseAvatarPreset = (value: unknown): BotAvatarPresetId | undefined => {
  if (value === undefined || value === '') return undefined;
  if (!isBotAvatarPresetId(value)) {
    throw new InputError('Avatar desconhecido.');
  }
  return value;
};

const parseAttachments = (value: unknown): BotAttachmentInput[] => {
  if (value === undefined) return [];
  if (!Array.isArray(value)) throw new InputError('Anexos inválidos.');
  return value.map(file => {
    if (typeof file !== 'object' || file === null) {
      throw new InputError('Anexo inválido.');
    }
    const record = file as { name?: unknown; mediaType?: unknown };
    if (typeof record.name !== 'string' || record.name.trim().length === 0) {
      throw new InputError('Nome do anexo é obrigatório.');
    }
    const mediaType =
      typeof record.mediaType === 'string' && record.mediaType.trim()
        ? record.mediaType.trim()
        : 'application/octet-stream';
    return { name: record.name.trim(), mediaType };
  });
};

const parseAction = (value: unknown): UiActionInput | undefined => {
  if (value === undefined) return undefined;
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    throw new InputError('Ação inválida.');
  }
  const record = value as { type?: unknown; payload?: unknown };
  if (typeof record.type !== 'string' || record.type.trim().length === 0) {
    throw new InputError('Ação inválida.');
  }
  if (
    record.payload !== undefined &&
    (typeof record.payload !== 'object' ||
      record.payload === null ||
      Array.isArray(record.payload))
  ) {
    throw new InputError('Ação inválida.');
  }
  return {
    type: record.type.trim(),
    payload: record.payload as Record<string, unknown> | undefined,
  };
};

const settle =
  (handle: (req: Request, res: Response) => Promise<void>) =>
  (req: Request, res: Response, next: NextFunction) => {
    handle(req, res).catch(next);
  };

export async function createRouter(
  options: RouterOptions,
): Promise<express.Router> {
  const { logger } = options;
  const config = options.config;
  const gateway = config?.getOptionalString('platformBots.agUi.baseUrl');
  const configured = Boolean(
    config?.has('kubernetes.clusterLocatorMethods') ||
      config?.has('platformBots.clusterName') ||
      gateway,
  );
  async function discover() {
    const cluster = config ? readDevCluster(config) : undefined;
    if (!cluster)
      return configured
        ? {
            ...unconfiguredKagentStatus(),
            configured: true,
            error: 'Configuração de cluster incompleta',
          }
        : unconfiguredKagentStatus();
    return loadKagentStatus(cluster, options.k8sGet ?? createK8sGet(cluster));
  }
  const store =
    options.provider ??
    options.store ??
    (configured
      ? clusterProvider(discover, gateway, options.agentFetch)
      : new PlatformBotsStore());
  const router = express.Router();
  router.use(express.json());

  router.get('/health', (_req, res) => {
    res.json({ status: 'ok' });
  });

  router.get('/media/:name', (req, res) => {
    sendMedia(
      typeof req.params.name === 'string' ? req.params.name : undefined,
      res,
    );
  });

  router.get(
    '/kagent',
    settle(async (_req, res) => {
      res.json(await discover());
    }),
  );

  router.get(
    '/bots',
    settle(async (_req, res) => {
      res.json(await store.listWorkspace());
    }),
  );

  router.post(
    '/bots',
    settle(async (req, res) => {
      const body = asRecord(req.body);
      const input: CreateBotInput = {
        name: String(body.name ?? ''),
        role: String(body.role ?? ''),
        instructions: String(body.instructions ?? ''),
        model: String(body.model ?? ''),
        toolIds: Array.isArray(body.toolIds) ? body.toolIds.map(String) : [],
        avatarPreset: parseAvatarPreset(body.avatarPreset),
      };
      const bot = await store.createBot(input);
      logger.info(`Created bot ${bot.id}`);
      res.status(201).json(bot);
    }),
  );

  router.get(
    '/bots/:id',
    settle(async (req, res) => {
      const bot = await store.getBot(idOf(req.params.id, 'Bot'));
      logger.debug(`Returning bot ${bot.id}`);
      res.json(bot);
    }),
  );

  router.post(
    '/bots/:id/read',
    settle(async (req, res) => {
      res.json(await store.markRead(idOf(req.params.id, 'Bot')));
    }),
  );

  router.get(
    '/bots/:id/messages',
    settle(async (req, res) => {
      res.json(await store.listMessages(idOf(req.params.id, 'Bot')));
    }),
  );

  router.post(
    '/bots/:id/messages',
    settle(async (req, res) => {
      const body = asRecord(req.body);
      const text = typeof body.text === 'string' ? body.text : '';
      const sent = await store.sendMessage(
        idOf(req.params.id, 'Bot'),
        text,
        parseAttachments(body.attachments),
        parseAction(body.action),
      );
      res.status(201).json(sent);
    }),
  );

  router.post(
    '/bots/:id/messages/:messageId/reactions',
    settle(async (req, res) => {
      const body = asRecord(req.body);
      const emoji = typeof body.emoji === 'string' ? body.emoji : '';
      if (!isReactionEmoji(emoji)) {
        throw new InputError('Reação não suportada.');
      }
      const message = await store.toggleReaction(
        idOf(req.params.id, 'Bot'),
        idOf(req.params.messageId, 'Mensagem'),
        emoji,
      );
      res.json(message);
    }),
  );

  router.get(
    '/bots/:id/memory',
    settle(async (req, res) => {
      const query = typeof req.query.q === 'string' ? req.query.q : undefined;
      res.json(await store.listMemory(idOf(req.params.id, 'Bot'), query));
    }),
  );

  router.delete(
    '/bots/:id/memory/:memoryId',
    settle(async (req, res) => {
      await store.deleteMemory(
        idOf(req.params.id, 'Bot'),
        idOf(req.params.memoryId, 'Memória'),
      );
      res.status(204).end();
    }),
  );

  router.get(
    '/bots/:id/routines',
    settle(async (req, res) => {
      res.json(await store.listRoutines(idOf(req.params.id, 'Bot')));
    }),
  );

  router.patch(
    '/bots/:id/routines/:routineId',
    settle(async (req, res) => {
      const body = asRecord(req.body);
      if (typeof body.enabled !== 'boolean') {
        throw new InputError('enabled precisa ser boolean.');
      }
      const routine = await store.setRoutineEnabled(
        idOf(req.params.id, 'Bot'),
        idOf(req.params.routineId, 'Rotina'),
        body.enabled,
      );
      res.json(routine);
    }),
  );

  router.get(
    '/bots/:id/connections',
    settle(async (req, res) => {
      res.json(await store.listConnections(idOf(req.params.id, 'Bot')));
    }),
  );

  return router;
}
