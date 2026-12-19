import {
  InputError,
  NotAllowedError,
  NotFoundError,
  ServiceUnavailableError,
} from '@backstage/errors';
import type {
  KagentClusterStatus,
  ListBotsResponse,
  PlatformBot,
} from '@devex-kit/backstage-plugin-platform-bots-common';
import { runAgent } from './agUi';
import type { BotsProvider } from './provider';

export function clusterProvider(
  discover: () => Promise<KagentClusterStatus>,
  gateway?: string,
  transport?: typeof fetch,
): BotsProvider {
  const base = gateway ? new URL(gateway) : undefined;
  if (
    base &&
    (base.username ||
      base.password ||
      base.search ||
      base.hash ||
      !(
        base.protocol === 'https:' ||
        (base.protocol === 'http:' &&
          ['localhost', '127.0.0.1', '[::1]'].includes(base.hostname))
      ))
  )
    throw new InputError('Use HTTPS ou loopback na URL do servidor AG-UI.');
  async function listWorkspace(): Promise<ListBotsResponse> {
    const cluster = await discover();
    if (!cluster.configured || !cluster.reachable)
      throw new ServiceUnavailableError(
        'Não foi possível consultar os agentes do cluster. Confira a configuração e as permissões.',
      );
    const items = cluster.agents.map(
      ({ name, namespace }): PlatformBot => ({
        id: `${namespace}:${name}`,
        name,
        groupId: namespace,
        role: `${cluster.clusterName} / ${namespace}`,
        runtime: base ? 'ag-ui' : 'discovery',
        placement: { cluster: cluster.clusterName, namespace },
        status: 'unknown',
        unreadCount: 0,
        description: 'Agent do Kubernetes',
        instructions: '',
        model: '',
        tools: [],
      }),
    );
    return {
      cluster,
      items,
      groups: [...new Set(items.map(i => i.groupId))].map(name => ({
        id: name,
        name,
      })),
    };
  }
  async function getBot(id: string) {
    const item = (await listWorkspace()).items.find(bot => bot.id === id);
    if (!item) throw new NotFoundError('Agente ausente no cluster.');
    return item;
  }
  async function unavailable(): Promise<never> {
    throw new NotAllowedError('Ação indisponível para agentes do cluster.');
  }
  async function empty(id: string) {
    await getBot(id);
    return { items: [] };
  }
  return {
    listWorkspace,
    getBot,
    markRead: getBot,
    listMessages: empty,
    async sendMessage(id, text, attachments, action) {
      if (!base || attachments.length || action) return unavailable();
      const bot = await getBot(id);
      const endpoint = new URL(base);
      endpoint.pathname = `${base.pathname.replace(
        /\/$/,
        '',
      )}/${encodeURIComponent(bot.groupId)}/${encodeURIComponent(bot.name)}`;
      return runAgent(endpoint, id, text, transport);
    },
    createBot: unavailable,
    deleteMemory: unavailable,
    toggleReaction: unavailable,
    setRoutineEnabled: unavailable,
    listRoutines: unavailable,
    listMemory: unavailable,
    listConnections: unavailable,
  };
}
