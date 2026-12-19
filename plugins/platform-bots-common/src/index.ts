import type { BotAvatarPresetId } from './avatarPresetIds.generated';

export const PLATFORM_BOTS_PLUGIN_ID = 'platform-bots';

export {
  BOT_AVATAR_PRESET_IDS,
  isBotAvatarPresetId,
} from './avatarPresetIds.generated';
export type { BotAvatarPresetId };

export const BOT_STATUSES = ['active', 'paused', 'error', 'unknown'] as const;
export type BotStatus = (typeof BOT_STATUSES)[number];

export const ACTIVITY_STATUSES = ['running', 'done', 'error'] as const;
export type ActivityStatus = (typeof ACTIVITY_STATUSES)[number];

export const MESSAGE_AUTHORS = ['user', 'bot'] as const;
export type MessageAuthor = (typeof MESSAGE_AUTHORS)[number];

export const ARTIFACT_KINDS = [
  'markdown',
  'code',
  'image',
  'video',
  'chart',
] as const;
export type ArtifactKind = (typeof ARTIFACT_KINDS)[number];

/**
 * kagent 1.0 (`lf.a2a.v1.Part`) marks tool and code parts with this metadata key.
 * Text that carries it is protocol traffic, not the answer.
 */
export const KAGENT_A2A_PART_TYPE_KEY = 'kagent.dev/a2a/part-type';

/** Boolean on a text part: model reasoning, not the answer. */
export const KAGENT_A2A_THOUGHT_KEY = 'kagent.dev/a2a/thought';

export const KAGENT_DATA_PART_TYPES = [
  'function_call',
  'function_response',
  'executable_code',
  'code_execution_result',
] as const;
export type KagentDataPartType = (typeof KAGENT_DATA_PART_TYPES)[number];

/**
 * Application metadata. kagent 1.0 preserves unknown metadata and does not
 * define alt text, captions, or a pointer from a part back to an artifact
 * (artifacts own their parts). These keys are ours.
 */
export const DEVEX_ALT_KEY = 'devex-kit/alt';
export const DEVEX_ARTIFACT_KEY = 'devex-kit/artifact-id';
export const DEVEX_CAPTIONS_KEY = 'devex-kit/captions';
export const DEVEX_CAPTIONS_LANG_KEY = 'devex-kit/captions-lang';
export const DEVEX_CAPTIONS_LABEL_KEY = 'devex-kit/captions-label';

/**
 * One A2A 1.0 part as kagent 1.0.1 JSON-encodes `lf.a2a.v1.Part`.
 * The proto oneof is `text` | `raw` | `url` | `data`. There is no `kind`.
 * `mediaType` is the JSON name of `media_type`.
 * `raw` is standard base64 (proto bytes).
 */
export interface A2APart {
  text?: string;
  raw?: string;
  url?: string;
  data?: unknown;
  metadata?: Record<string, unknown>;
  filename?: string;
  mediaType?: string;
}

export type ClassifiedPart =
  | { content: 'text'; text: string; thought: boolean }
  | {
      content: 'file';
      source: 'url' | 'raw' | 'artifact';
      url?: string;
      raw?: string;
      artifactId?: string;
      mediaType: string;
      filename?: string;
    }
  | { content: 'data'; data: unknown; partType?: string }
  | { content: 'empty' };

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
  runtime?: 'discovery' | 'ag-ui';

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
  cluster?: KagentClusterStatus;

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

export interface BotTurnMetrics {
  inputTokens?: number;
  outputTokens?: number;
  totalTokens?: number;
  firstTextMs?: number;
  elapsedMs: number;
  calls: {
    id: string;
    name: string;
    status: 'pending' | 'returned' | 'failed';
    durationMs?: number;
  }[];
}

export interface ChatArtifact {
  chart?: {
    kind: 'line' | 'bar';
    summary: string;
    rows: { label: string; value: number }[];
  };
  id: string;
  title: string;
  kind: ArtifactKind;
  language?: string;
  /** Markdown/code body, or a `media/…` path for image and video. */
  body: string;
  mediaType?: string;
  alt?: string;
}

export interface ChatMessage {
  metrics?: BotTurnMetrics;
  id: string;
  botId: string;
  author: MessageAuthor;
  /** Plain text mirror of the answer. Rich content lives in `parts`. */
  text: string;
  createdAt: string;
  attachments: ChatAttachment[];
  reactions: MessageReaction[];
  activity: ActivityEvent[];
  artifacts: ChatArtifact[];
  /**
   * A2A 1.0 parts. Absent on older messages; the UI then renders `text`.
   * A KagentProvider can copy `task.status.message.parts` and artifact parts here.
   */
  parts?: A2APart[];
}

export interface ListMessagesResponse {
  items: ChatMessage[];
}

/** Button press from a declarative UI part. Data only. Never code. */
export interface UiActionInput {
  type: string;
  payload?: Record<string, unknown>;
}

export interface SendMessageInput {
  text: string;
  attachments?: ChatAttachmentInput[];
  action?: UiActionInput;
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

export interface KagentPodSummary {
  namespace: string;
  name: string;
  phase: string;
  ready: boolean;
}

export interface KagentResourceSummary {
  namespace: string;
  name: string;
  kind: 'Agent' | 'Harness';
}

/**
 * GET /kagent. `configured` is false until `yarn dev:cluster up` has written
 * the gitignored env file the dev app sources.
 */
export interface KagentClusterStatus {
  configured: boolean;
  reachable: boolean;
  clusterName: string;
  pods: KagentPodSummary[];
  agents: KagentResourceSummary[];
  harnesses: KagentResourceSummary[];
  error?: string;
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

export const partMetadataString = (
  part: A2APart,
  key: string,
): string | undefined => {
  const value = part.metadata?.[key];
  return typeof value === 'string' && value.length > 0 ? value : undefined;
};

const mediaTypeOf = (part: A2APart): string => {
  if (typeof part.mediaType === 'string' && part.mediaType.trim()) {
    return part.mediaType.trim();
  }
  const name = part.filename?.toLowerCase() ?? '';
  if (name.endsWith('.gif')) return 'image/gif';
  if (name.endsWith('.png')) return 'image/png';
  if (name.endsWith('.jpg') || name.endsWith('.jpeg')) return 'image/jpeg';
  if (name.endsWith('.webp')) return 'image/webp';
  if (name.endsWith('.mp4')) return 'video/mp4';
  if (name.endsWith('.webm')) return 'video/webm';
  return 'application/octet-stream';
};

const filePart = (
  part: A2APart,
  source: 'url' | 'raw' | 'artifact',
): ClassifiedPart => ({
  content: 'file',
  source,
  url: typeof part.url === 'string' ? part.url : undefined,
  raw: typeof part.raw === 'string' ? part.raw : undefined,
  artifactId: partMetadataString(part, DEVEX_ARTIFACT_KEY),
  mediaType: mediaTypeOf(part),
  filename: part.filename,
});

/**
 * Pick the oneof the way kagent 1.0 clients do.
 * A part-type on text hides that text (tool traffic).
 * `url` / `raw` are files. `data` is structured (tool call or a UI spec).
 */
export const classifyPart = (part: A2APart): ClassifiedPart => {
  const partType = partMetadataString(part, KAGENT_A2A_PART_TYPE_KEY);
  const thought = part.metadata?.[KAGENT_A2A_THOUGHT_KEY] === true;
  const hasUrl = typeof part.url === 'string' && part.url.length > 0;
  const hasRaw = typeof part.raw === 'string' && part.raw.length > 0;
  const artifactId = partMetadataString(part, DEVEX_ARTIFACT_KEY);
  if (hasUrl) return filePart(part, 'url');
  if (hasRaw) return filePart(part, 'raw');
  if (artifactId) return filePart(part, 'artifact');
  if (part.data !== undefined) {
    return { content: 'data', data: part.data, partType };
  }
  if (typeof part.text === 'string' && !partType) {
    return { content: 'text', text: part.text, thought };
  }
  return { content: 'empty' };
};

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
