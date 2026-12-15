import type {
  BotAttachmentInput,
  BotRoutine,
  UiActionInput,
  ChatMessage,
  CreateBotInput,
  ReactionEmoji,
  ListBotsResponse,
  ListConnectionsResponse,
  ListMemoryResponse,
  ListMessagesResponse,
  ListRoutinesResponse,
  PlatformBot,
  SendMessageResponse,
} from '@devex-kit/backstage-plugin-platform-bots-common';

/**
 * Runtime behind the HTTP routes. Every method is async so a KagentProvider
 * can await the Kubernetes API and A2A without a second interface.
 * `PlatformBotsStore` is the dev mock. Do not ship it.
 */
export interface BotsProvider {
  listWorkspace(): Promise<ListBotsResponse>;
  getBot(id: string): Promise<PlatformBot>;
  createBot(input: CreateBotInput): Promise<PlatformBot>;
  listMessages(botId: string): Promise<ListMessagesResponse>;
  sendMessage(
    botId: string,
    text: string,
    attachments: BotAttachmentInput[],
    action?: UiActionInput,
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
}
