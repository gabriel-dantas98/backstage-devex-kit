import type {
  BotGroup,
  BotStatus,
  PlatformBot,
} from '@devex-kit/backstage-plugin-platform-bots-common';

export interface BotSection {
  id: string;
  name: string;
  bots: PlatformBot[];
}

export const filterBots = (
  bots: readonly PlatformBot[],
  query: string,
): PlatformBot[] => {
  const q = query.trim().toLowerCase();
  if (!q) return [...bots];
  return bots.filter(bot =>
    `${bot.name} ${bot.role} ${bot.description}`.toLowerCase().includes(q),
  );
};

export const sectionsFor = (
  groups: readonly BotGroup[],
  bots: readonly PlatformBot[],
): BotSection[] => {
  const known = new Set(groups.map(group => group.id));
  const sections: BotSection[] = groups
    .map(group => ({
      id: group.id,
      name: group.name,
      bots: bots.filter(bot => bot.groupId === group.id),
    }))
    .filter(section => section.bots.length > 0);
  const loose = bots.filter(bot => !known.has(bot.groupId));
  if (loose.length > 0) {
    sections.push({ id: 'outros', name: 'Outros', bots: loose });
  }
  return sections;
};

export const statusLabel = (status: BotStatus): string => {
  switch (status) {
    case 'active':
      return 'Ativo';
    case 'paused':
      return 'Pausado';
    case 'unknown':
      return 'Desconhecido';
    case 'error':
      return 'Com erro';
    default: {
      const exhaustive: never = status;
      return exhaustive;
    }
  }
};

export const formatWhen = (iso: string): string => {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return new Intl.DateTimeFormat('pt-BR', {
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
};
