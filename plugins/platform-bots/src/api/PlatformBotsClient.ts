import type { DiscoveryApi, FetchApi } from '@backstage/frontend-plugin-api';
import { PLATFORM_BOTS_PLUGIN_ID } from '@devex-kit/backstage-plugin-platform-bots-common';
import type {
  BotRoutine,
  ChatMessage,
  CreateBotInput,
  ListBotsResponse,
  ListConnectionsResponse,
  ListMemoryResponse,
  ListMessagesResponse,
  ListRoutinesResponse,
  PlatformBot,
  ReactionEmoji,
  SendMessageInput,
  SendMessageResponse,
} from '@devex-kit/backstage-plugin-platform-bots-common';

export class PlatformBotsApiError extends Error {
  readonly status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = 'PlatformBotsApiError';
    this.status = status;
  }
}

/**
 * HTTP contract for platform-bots. Chat replies arrive whole; the UI reveals
 * them as a stream. A KagentProvider later streams `BotTurnEvent`s over A2A
 * into the same `SendMessageResponse`.
 */
export interface PlatformBotsApi {
  listWorkspace(): Promise<ListBotsResponse>;
  createBot(input: CreateBotInput): Promise<PlatformBot>;
  listMessages(botId: string): Promise<ListMessagesResponse>;
  /**
   * One finished turn. The dev backend returns the whole reply.
   * A KagentProvider streams `BotTurnEvent`s over A2A and this client
   * folds them into the same `SendMessageResponse`.
   */
  sendMessage(
    botId: string,
    input: SendMessageInput,
  ): Promise<SendMessageResponse>;
  toggleReaction(
    botId: string,
    messageId: string,
    emoji: ReactionEmoji,
  ): Promise<ChatMessage>;
  markRead(botId: string): Promise<PlatformBot>;
  listMemory(botId: string, query?: string): Promise<ListMemoryResponse>;
  deleteMemory(botId: string, memoryId: string): Promise<void>;
  listRoutines(botId: string): Promise<ListRoutinesResponse>;
  setRoutineEnabled(
    botId: string,
    routineId: string,
    enabled: boolean,
  ): Promise<BotRoutine>;
  listConnections(botId: string): Promise<ListConnectionsResponse>;
  /** Backend base URL, used to resolve `media/…` file parts. */
  mediaBase(): Promise<string>;
}

const botPath = (botId: string) => `bots/${encodeURIComponent(botId)}`;

const readError = (payload: unknown, status: number): string => {
  if (typeof payload === 'object' && payload !== null) {
    const record = payload as {
      message?: unknown;
      error?: { message?: unknown };
    };
    if (typeof record.error?.message === 'string') return record.error.message;
    if (typeof record.message === 'string') return record.message;
  }
  return `HTTP ${status}`;
};

export class PlatformBotsClient implements PlatformBotsApi {
  private readonly discoveryApi: DiscoveryApi;
  private readonly fetchApi: FetchApi;

  constructor(options: { discoveryApi: DiscoveryApi; fetchApi: FetchApi }) {
    this.discoveryApi = options.discoveryApi;
    this.fetchApi = options.fetchApi;
  }

  listWorkspace(): Promise<ListBotsResponse> {
    return this.send('/bots');
  }

  createBot(input: CreateBotInput): Promise<PlatformBot> {
    return this.send('/bots', { method: 'POST', body: input });
  }

  listMessages(botId: string): Promise<ListMessagesResponse> {
    return this.send(`/${botPath(botId)}/messages`);
  }

  sendMessage(
    botId: string,
    input: SendMessageInput,
  ): Promise<SendMessageResponse> {
    return this.send(`/${botPath(botId)}/messages`, {
      method: 'POST',
      body: input,
    });
  }

  toggleReaction(
    botId: string,
    messageId: string,
    emoji: ReactionEmoji,
  ): Promise<ChatMessage> {
    return this.send(
      `/${botPath(botId)}/messages/${encodeURIComponent(messageId)}/reactions`,
      { method: 'POST', body: { emoji } },
    );
  }

  markRead(botId: string): Promise<PlatformBot> {
    return this.send(`/${botPath(botId)}/read`, { method: 'POST' });
  }

  listMemory(botId: string, query?: string): Promise<ListMemoryResponse> {
    const q = query?.trim();
    const suffix = q ? `?q=${encodeURIComponent(q)}` : '';
    return this.send(`/${botPath(botId)}/memory${suffix}`);
  }

  async deleteMemory(botId: string, memoryId: string): Promise<void> {
    await this.send<void>(
      `/${botPath(botId)}/memory/${encodeURIComponent(memoryId)}`,
      { method: 'DELETE' },
    );
  }

  listRoutines(botId: string): Promise<ListRoutinesResponse> {
    return this.send(`/${botPath(botId)}/routines`);
  }

  setRoutineEnabled(
    botId: string,
    routineId: string,
    enabled: boolean,
  ): Promise<BotRoutine> {
    return this.send(
      `/${botPath(botId)}/routines/${encodeURIComponent(routineId)}`,
      { method: 'PATCH', body: { enabled } },
    );
  }

  listConnections(botId: string): Promise<ListConnectionsResponse> {
    return this.send(`/${botPath(botId)}/connections`);
  }

  mediaBase(): Promise<string> {
    return this.discoveryApi.getBaseUrl(PLATFORM_BOTS_PLUGIN_ID);
  }

  private async send<T>(
    path: string,
    init?: { method?: string; body?: unknown },
  ): Promise<T> {
    const base = await this.discoveryApi.getBaseUrl(PLATFORM_BOTS_PLUGIN_ID);
    const res = await this.fetchApi.fetch(`${base}${path}`, {
      method: init?.method ?? 'GET',
      headers:
        init?.body === undefined
          ? { accept: 'application/json' }
          : {
              accept: 'application/json',
              'content-type': 'application/json',
            },
      body: init?.body === undefined ? undefined : JSON.stringify(init.body),
    });
    if (res.status === 204) return undefined as T;
    const payload: unknown = await res.json().catch(() => undefined);
    if (!res.ok) {
      throw new PlatformBotsApiError(
        readError(payload, res.status),
        res.status,
      );
    }
    return payload as T;
  }
}
