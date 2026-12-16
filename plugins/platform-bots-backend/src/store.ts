import { InputError, NotFoundError } from '@backstage/errors';
import {
  grantsFor,
  isBotAvatarPresetId,
  isKnownModel,
  isKnownTool,
  isReactionEmoji,
} from '@devex-kit/backstage-plugin-platform-bots-common';
import type {
  BotAvatarPresetId,
  BotAttachmentInput,
  BotConnection,
  BotGroup,
  BotMemory,
  BotRoutine,
  BotToolSource,
  ChatAttachment,
  ChatMessage,
  CreateBotInput,
  UiActionInput,
  ListBotsResponse,
  ListConnectionsResponse,
  ListMemoryResponse,
  ListMessagesResponse,
  ListRoutinesResponse,
  PlatformBot,
  ReactionEmoji,
  SendMessageResponse,
} from '@devex-kit/backstage-plugin-platform-bots-common';
import type { BotsProvider } from './provider';
import { draftReply } from './reply';
import { createSeed, type PlatformBotsSeed } from './seed';

const userParts = (body: string, action?: UiActionInput) => {
  const text = body ? [{ text: body }] : [];
  if (!action) return text;
  return [
    ...text,
    {
      data: {
        type: 'ui.action',
        action: action.type,
        payload: action.payload ?? {},
      },
    },
  ];
};

const clone = <T>(value: T): T => structuredClone(value);

const LIMIT = { name: 80, role: 80, instructions: 4000 } as const;

const optionalPreset = (
  value: BotAvatarPresetId | undefined,
): BotAvatarPresetId | undefined => {
  if (value === undefined) return undefined;
  if (!isBotAvatarPresetId(value)) {
    throw new InputError('Avatar desconhecido.');
  }
  return value;
};

const requireText = (value: unknown, label: string, max: number): string => {
  if (typeof value !== 'string' || value.trim().length === 0) {
    throw new InputError(`${label} é obrigatório.`);
  }
  const text = value.trim();
  if (text.length > max) {
    throw new InputError(`${label} passa de ${max} caracteres.`);
  }
  return text;
};

const DEV_PLACEMENT = { cluster: 'dev', namespace: 'platform-bots' } as const;

const toolSourcesFor = (
  botId: string,
  toolIds: readonly string[],
): BotToolSource[] =>
  toolIds.length === 0
    ? []
    : [
        {
          id: `${botId}-mcp`,
          kind: 'mcp',
          name: 'backstage',
          serverKind: 'RemoteMCPServer',
          toolNames: [...toolIds],
        },
      ];

const toggleEmoji = (
  reactions: ChatMessage['reactions'],
  emoji: ReactionEmoji,
): ChatMessage['reactions'] => {
  const current = reactions.find(reaction => reaction.emoji === emoji);
  if (!current) {
    return [...reactions, { emoji, count: 1, reactedByMe: true }];
  }
  const reactedByMe = !current.reactedByMe;
  const count = Math.max(0, current.count + (reactedByMe ? 1 : -1));
  const next = reactions
    .map(reaction =>
      reaction.emoji === emoji ? { ...reaction, count, reactedByMe } : reaction,
    )
    .filter(reaction => reaction.count > 0);
  return next;
};

export class PlatformBotsStore implements BotsProvider {
  private bots: PlatformBot[];
  private groups: BotGroup[];
  private messages: ChatMessage[];
  private memories: BotMemory[];
  private routines: BotRoutine[];
  private connections: BotConnection[];
  private seq = 100;

  constructor(seed: PlatformBotsSeed = createSeed()) {
    this.bots = seed.bots;
    this.groups = seed.groups;
    this.messages = seed.messages;
    this.memories = seed.memories;
    this.routines = seed.routines;
    this.connections = seed.connections;
  }

  async listWorkspace(): Promise<ListBotsResponse> {
    return { items: clone(this.bots), groups: clone(this.groups) };
  }

  async getBot(id: string): Promise<PlatformBot> {
    const bot = this.bots.find(item => item.id === id);
    if (!bot) throw new NotFoundError(`Bot ${id} not found`);
    return clone(bot);
  }

  async createBot(input: CreateBotInput): Promise<PlatformBot> {
    const name = requireText(input.name, 'Nome', LIMIT.name);
    const role = requireText(input.role, 'Cargo', LIMIT.role);
    const instructions = requireText(
      input.instructions,
      'Instruções',
      LIMIT.instructions,
    );
    if (!isKnownModel(input.model)) {
      throw new InputError(`Modelo desconhecido: ${input.model}`);
    }
    const toolIds = Array.isArray(input.toolIds) ? input.toolIds : [];
    const unknown = toolIds.find(id => !isKnownTool(id));
    if (unknown) throw new InputError(`Ferramenta desconhecida: ${unknown}`);

    const groupId = 'meus';
    if (!this.groups.some(group => group.id === groupId)) {
      this.groups.push({ id: groupId, name: 'Meus bots' });
    }

    const id = `bot-${this.seq++}`;
    const bot: PlatformBot = {
      id,
      name,
      role,
      description: instructions.slice(0, 90),
      instructions,
      model: input.model,
      modelConfig: { name: input.model },
      placement: { ...DEV_PLACEMENT },
      toolSources: toolSourcesFor(id, toolIds),
      status: 'active',
      tools: grantsFor(toolIds),
      unreadCount: 0,
      groupId,
      avatarPreset: optionalPreset(input.avatarPreset),
    };
    this.bots.push(bot);
    return clone(bot);
  }

  async listMessages(botId: string): Promise<ListMessagesResponse> {
    await this.getBot(botId);
    return {
      items: clone(this.messages.filter(message => message.botId === botId)),
    };
  }

  async sendMessage(
    botId: string,
    text: string,
    attachments: BotAttachmentInput[],
    action?: UiActionInput,
  ): Promise<SendMessageResponse> {
    const bot = this.bots.find(item => item.id === botId);
    if (!bot) throw new NotFoundError(`Bot ${botId} not found`);
    const body = text.trim();
    const files = this.normalizeAttachments(attachments);
    if (!body && files.length === 0) {
      throw new InputError('Mensagem vazia.');
    }
    if (body.length > 4000) {
      throw new InputError('Mensagem passa de 4000 caracteres.');
    }

    const userMessage = this.stamp({
      botId,
      author: 'user',
      text: body,
      attachments: files,
      reactions: [],
      activity: [],
      artifacts: [],
      parts: userParts(body, action),
    });
    const draft = draftReply(
      bot,
      body || files.map(file => file.name).join(', '),
    );
    const botMessage = this.stamp({ botId, ...draft });
    this.messages.push(userMessage, botMessage);
    bot.lastRunAt = botMessage.createdAt;
    return { userMessage: clone(userMessage), botMessage: clone(botMessage) };
  }

  async toggleReaction(
    botId: string,
    messageId: string,
    emoji: ReactionEmoji,
  ): Promise<ChatMessage> {
    await this.getBot(botId);
    if (!isReactionEmoji(emoji)) {
      throw new InputError('Reação não suportada.');
    }
    const message = this.messages.find(
      item => item.id === messageId && item.botId === botId,
    );
    if (!message) throw new NotFoundError(`Message ${messageId} not found`);
    message.reactions = toggleEmoji(message.reactions, emoji);
    return clone(message);
  }

  async markRead(botId: string): Promise<PlatformBot> {
    const bot = this.bots.find(item => item.id === botId);
    if (!bot) throw new NotFoundError(`Bot ${botId} not found`);
    bot.unreadCount = 0;
    return clone(bot);
  }

  async listMemory(botId: string, query?: string): Promise<ListMemoryResponse> {
    await this.getBot(botId);
    const q = query?.trim().toLowerCase() ?? '';
    const items = this.memories.filter(memory => {
      if (memory.botId !== botId) return false;
      return q.length === 0 || memory.text.toLowerCase().includes(q);
    });
    return { items: clone(items) };
  }

  async deleteMemory(botId: string, memoryId: string): Promise<void> {
    await this.getBot(botId);
    const index = this.memories.findIndex(
      memory => memory.id === memoryId && memory.botId === botId,
    );
    if (index < 0) throw new NotFoundError(`Memory ${memoryId} not found`);
    this.memories.splice(index, 1);
  }

  async listRoutines(botId: string): Promise<ListRoutinesResponse> {
    await this.getBot(botId);
    return {
      items: clone(this.routines.filter(routine => routine.botId === botId)),
    };
  }

  async setRoutineEnabled(
    botId: string,
    routineId: string,
    enabled: boolean,
  ): Promise<BotRoutine> {
    await this.getBot(botId);
    const routine = this.routines.find(
      item => item.id === routineId && item.botId === botId,
    );
    if (!routine) throw new NotFoundError(`Routine ${routineId} not found`);
    routine.enabled = enabled;
    return clone(routine);
  }

  async listConnections(botId: string): Promise<ListConnectionsResponse> {
    await this.getBot(botId);
    return {
      items: clone(
        this.connections.filter(connection => connection.botId === botId),
      ),
    };
  }

  private stamp(message: Omit<ChatMessage, 'id' | 'createdAt'>): ChatMessage {
    const id = `msg-${this.seq++}`;
    return {
      ...message,
      id,
      createdAt: new Date().toISOString(),
      attachments: message.attachments.map(file => ({
        ...file,
        id: file.id || `file-${this.seq++}`,
      })),
      activity: message.activity.map(event => ({
        ...event,
        id: `act-${this.seq++}`,
      })),
      artifacts: message.artifacts.map(artifact => ({
        ...artifact,
        id: `art-${this.seq++}`,
      })),
    };
  }

  private normalizeAttachments(
    attachments: BotAttachmentInput[],
  ): ChatAttachment[] {
    if (attachments.length > 4) {
      throw new InputError('No máximo 4 anexos.');
    }
    return attachments.map(file => {
      if (typeof file !== 'object' || file === null) {
        throw new InputError('Anexo inválido.');
      }
      const record = file as { name?: unknown; mediaType?: unknown };
      const name = requireText(record.name, 'Nome do anexo', 120);
      const mediaType =
        typeof record.mediaType === 'string' && record.mediaType.trim()
          ? record.mediaType.trim()
          : 'application/octet-stream';
      return {
        id: '',
        name: name.slice(0, 120),
        mediaType: mediaType.slice(0, 120),
      };
    });
  }
}
