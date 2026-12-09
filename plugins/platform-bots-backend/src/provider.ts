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
  SendMessageResponse,
} from '@devex-kit/backstage-plugin-platform-bots-common';

/**
 * Runtime behind the HTTP routes.
 * `PlatformBotsStore` is the dev mock. A future `KagentProvider` talks to
 * Agent CRs through `@backstage/plugin-kubernetes-node` and streams turns
 * over A2A. Both implement this interface; the router does not care which.
 */
export interface BotsProvider {
  listWorkspace(): ListBotsResponse;
  getBot(id: string): PlatformBot;
  createBot(input: CreateBotInput): PlatformBot;
  listMessages(botId: string): ListMessagesResponse;
  sendMessage(
    botId: string,
    text: unknown,
    attachments: unknown,
  ): SendMessageResponse;
  toggleReaction(botId: string, messageId: string, emoji: unknown): ChatMessage;
  markRead(botId: string): PlatformBot;
  listMemory(botId: string, query?: string): ListMemoryResponse;
  deleteMemory(botId: string, memoryId: string): void;
  listRoutines(botId: string): ListRoutinesResponse;
  setRoutineEnabled(
    botId: string,
    routineId: string,
    enabled: unknown,
  ): BotRoutine;
  listConnections(botId: string): ListConnectionsResponse;
}
