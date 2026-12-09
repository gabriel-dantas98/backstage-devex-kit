export const PLATFORM_BOTS_PLUGIN_ID = 'platform-bots';

export const BOT_STATUSES = ['active', 'paused', 'error'] as const;
export type BotStatus = (typeof BOT_STATUSES)[number];

export interface PlatformBot {
  id: string;
  name: string;
  description: string;
  status: BotStatus;
  lastRunAt?: string;
}

export interface ListBotsResponse {
  items: PlatformBot[];
}

export const isBotStatus = (value: unknown): value is BotStatus =>
  typeof value === 'string' &&
  (BOT_STATUSES as readonly string[]).includes(value);
