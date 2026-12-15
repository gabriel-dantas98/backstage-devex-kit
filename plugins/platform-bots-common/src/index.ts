import type { BotAvatarPresetId } from './avatarPresetIds.generated';

export const PLATFORM_BOTS_PLUGIN_ID = 'platform-bots';

export {
  BOT_AVATAR_PRESET_IDS,
  isBotAvatarPresetId,
} from './avatarPresetIds.generated';
export type { BotAvatarPresetId };

export const BOT_STATUSES = ['active', 'paused', 'error'] as const;
export type BotStatus = (typeof BOT_STATUSES)[number];

export const ACTIVITY_STATUSES = ['running', 'done', 'error'] as const;
export type ActivityStatus = (typeof ACTIVITY_STATUSES)[number];

export const MESSAGE_AUTHORS = ['user', 'bot'] as const;
export type MessageAuthor = (typeof MESSAGE_AUTHORS)[number];

export const ARTIFACT_KINDS = ['markdown', 'code'] as const;
export type ArtifactKind = (typeof ARTIFACT_KINDS)[number];

export const CONNECTION_STATUSES = ['connected', 'disconnected'] as const;
export type ConnectionStatus = (typeof CONNECTION_STATUSES)[number];

export const REACTION_EMOJIS = ['👍', '👀', '✅'] as const;
export type ReactionEmoji = (typeof REACTION_EMOJIS)[number];

export interface BotModelOption {
  id: string;
  label: string;
}

export const BOT_MODELS: readonly BotModelOption[] = [
  { id: 'grok-4', label: 'Grok 4' },
  { id: 'claude-sonnet', label: 'Claude Sonnet' },
  { id: 'gpt-4.1', label: 'GPT-4.1' },
  { id: 'gemini-2.5', label: 'Gemini 2.5' },
];

export interface BotToolDefinition {
  id: string;
  name: string;
  description: string;
}

export const BOT_TOOL_CATALOG: readonly BotToolDefinition[] = [
  {
    id: 'catalog.search',
    name: 'Catálogo',
    description: 'Lê componentes, owners e sistemas no catálogo.',
  },
  {
    id: 'github.prs',
    name: 'Pull requests',
    description: 'Consulta e comenta pull requests.',
  },
  {
    id: 'k8s.rollout',
    name: 'Rollout',
    description: 'Vê deploys e o estado do rollout.',
  },
  {
    id: 'cost.query',
    name: 'Custos',
    description: 'Lê o digest de custo de cloud.',
  },
  {
    id: 'pagerduty.incidents',
    name: 'Incidentes',
    description: 'Lê e reconhece incidentes.',
  },
  {
    id: 'docs.write',
    name: 'Docs',
    description: 'Propõe alterações em TechDocs.',
  },
];

export interface BotToolGrant {
  id: string;
  name: string;
  description: string;
  enabled: boolean;
}

/** ObjectReference to a kagent ModelConfig. */
export interface BotModelConfigRef {
  name: string;
  namespace?: string;
}

/**
 * Where the agent object lives.
 * `cluster` is a Backstage kubernetes cluster name (clusterLocatorMethods).
 * `namespace` is the Agent metadata.namespace.
 */
export interface BotPlacement {
  cluster: string;
  namespace: string;
}

export const BOT_TOOL_SOURCE_KINDS = ['mcp', 'subAgent'] as const;
export type BotToolSourceKind = (typeof BOT_TOOL_SOURCE_KINDS)[number];

/**
 * One kagent 1.0 (api.kagent.dev/v1alpha3) ToolBinding.
 * `mcp` selects tools from an MCP server.
 * `subAgent` names an AgentTemplate. The parent's runtime compiles that
 * template in; it is not a separate A2A call.
 * `namespace`, when set, is the only namespace the reference may use.
 * Omitted means the agent's own namespace.
 * An empty `toolNames` list means every tool on that MCP server.
 */
export interface BotToolSource {
  id: string;
  kind: BotToolSourceKind;
  name: string;
  namespace?: string;
  serverKind?: string;
  toolNames: string[];
}

export interface PlatformBot {
  id: string;
  name: string;
  role: string;
  description: string;
  /**
   * AgentTemplate.spec.systemPrompt in kagent 1.0.
   * Older kagent docs call the same text systemMessage.
   */
  instructions: string;
  /**
   * Model id shown in the UI (ModelConfig.spec.model).
   * The CR to resolve is `modelConfig`.
   */
  model: string;
  status: BotStatus;
  modelConfig?: BotModelConfigRef;
  placement?: BotPlacement;
  toolSources?: BotToolSource[];
  tools: BotToolGrant[];
  unreadCount: number;
  groupId: string;
  lastRunAt?: string;
  /** Catalog id. Omitted: the client hashes `id` into a preset. */
  avatarPreset?: BotAvatarPresetId;
}

export interface BotGroup {
  id: string;
  name: string;
}

export interface ListBotsResponse {
  items: PlatformBot[];
  groups: BotGroup[];
}

export interface ChatAttachment {
  id: string;
  name: string;
  mediaType: string;
}

export interface ChatAttachmentInput {
  name: string;
  mediaType: string;
}

/** Alias used by BotsProvider. Same shape as a chat upload. */
export type BotAttachmentInput = ChatAttachmentInput;

export interface MessageReaction {
  emoji: ReactionEmoji;
  count: number;
  reactedByMe: boolean;
}

export interface ActivityEvent {
  id: string;
  label: string;
  detail: string;
  status: ActivityStatus;
  technical?: string;
}

export interface ChatArtifact {
  id: string;
  title: string;
  kind: ArtifactKind;
  language?: string;
  body: string;
}

export interface ChatMessage {
  id: string;
  botId: string;
  author: MessageAuthor;
  text: string;
  createdAt: string;
  attachments: ChatAttachment[];
  reactions: MessageReaction[];
  activity: ActivityEvent[];
  artifacts: ChatArtifact[];
}

export interface ListMessagesResponse {
  items: ChatMessage[];
}

export interface SendMessageInput {
  text: string;
  attachments?: ChatAttachmentInput[];
}

export interface SendMessageResponse {
  userMessage: ChatMessage;
  botMessage: ChatMessage;
}

/**
 * One delta of an agent turn. The dev API returns a finished SendMessageResponse.
 * A KagentProvider can stream these over A2A (`/agents/{namespace}/{name}`)
 * and the client folds them into the same ChatMessage.
 */
export type BotTurnEvent =
  | { type: 'activity'; activity: ActivityEvent }
  | { type: 'text'; text: string }
  | { type: 'message'; message: ChatMessage };

export interface BotMemory {
  id: string;
  botId: string;
  text: string;
  createdAt: string;
}

export interface ListMemoryResponse {
  items: BotMemory[];
}

export interface BotRoutine {
  id: string;
  botId: string;
  name: string;
  scheduleLabel: string;
  prompt: string;
  enabled: boolean;
  nextRunAt?: string;
}

export interface ListRoutinesResponse {
  items: BotRoutine[];
}

export interface BotConnection {
  id: string;
  botId: string;
  name: string;
  kind: string;
  status: ConnectionStatus;
}

export interface ListConnectionsResponse {
  items: BotConnection[];
}

export interface CreateBotInput {
  name: string;
  role: string;
  instructions: string;
  model: string;
  toolIds: string[];
  avatarPreset?: BotAvatarPresetId;
}

export const isBotStatus = (value: unknown): value is BotStatus =>
  typeof value === 'string' &&
  (BOT_STATUSES as readonly string[]).includes(value);

export const isActivityStatus = (value: unknown): value is ActivityStatus =>
  typeof value === 'string' &&
  (ACTIVITY_STATUSES as readonly string[]).includes(value);

export const isReactionEmoji = (value: unknown): value is ReactionEmoji =>
  typeof value === 'string' &&
  (REACTION_EMOJIS as readonly string[]).includes(value);

export const isKnownModel = (id: string): boolean =>
  BOT_MODELS.some(model => model.id === id);

export const isKnownTool = (id: string): boolean =>
  BOT_TOOL_CATALOG.some(tool => tool.id === id);

export const modelLabel = (id: string): string =>
  BOT_MODELS.find(model => model.id === id)?.label ?? id;

export const grantsFor = (enabledIds: readonly string[]): BotToolGrant[] => {
  const enabled = new Set(enabledIds);
  return BOT_TOOL_CATALOG.map(tool => ({
    id: tool.id,
    name: tool.name,
    description: tool.description,
    enabled: enabled.has(tool.id),
  }));
};

/** A user-reviewable draft passed in Backstage navigation state. Never auto-send. */
export interface BotDraft {
  botId: string;
  text: string;
}

export function readBotDraft(state: unknown): BotDraft | undefined {
  if (!state || typeof state !== 'object' || !('botDraft' in state))
    return undefined;
  const draft = state.botDraft;
  if (
    !draft ||
    typeof draft !== 'object' ||
    !('botId' in draft) ||
    !('text' in draft)
  )
    return undefined;
  const { botId, text } = draft;
  if (
    typeof botId !== 'string' ||
    !botId ||
    typeof text !== 'string' ||
    !text.trim() ||
    text.length > 4000
  )
    return undefined;
  return { botId, text };
}
