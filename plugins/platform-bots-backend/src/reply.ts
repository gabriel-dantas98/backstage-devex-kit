import { investigate } from './investigation';
import type {
  ActivityEvent,
  ChatArtifact,
  ChatMessage,
  PlatformBot,
} from '@devex-kit/backstage-plugin-platform-bots-common';

export type BotReplyDraft = Pick<
  ChatMessage,
  | 'author'
  | 'text'
  | 'attachments'
  | 'reactions'
  | 'activity'
  | 'artifacts'
  | 'parts'
>;

const clip = (text: string) => text.trim().slice(0, 80);

/**
 * Deterministic stand-in for a model reply. A real runtime replaces this
 * function; the message shape stays the same.
 */
export const draftReply = (bot: PlatformBot, text: string): BotReplyDraft => {
  if (bot.id === 'deploy-bot' && /(^Investigue a falha de |^Log:)/im.test(text))
    return investigate(text);
  const wantsReport = /relat[oó]rio/i.test(text);
  const activity: ActivityEvent[] = [
    {
      id: 'draft-search',
      label: 'Pesquisando',
      detail: 'catálogo e pipelines',
      status: 'done',
      technical: `catalog.search q=${JSON.stringify(clip(text))}`,
    },
    {
      id: 'draft-memory',
      label: 'Consultou a memória',
      detail: 'notas deste bot',
      status: 'done',
      technical: 'search_memory scope=bot hits=1',
    },
  ];
  const artifacts: ChatArtifact[] = [];
  if (wantsReport) {
    activity.push({
      id: 'draft-report',
      label: 'Criou o relatório',
      detail: 'resumo.md',
      status: 'done',
      technical: 'artifact.write resumo.md',
    });
    artifacts.push({
      id: 'draft-art',
      title: 'resumo.md',
      kind: 'markdown',
      body: [
        '# Resumo',
        '',
        `Pedido: ${text.trim()}`,
        '',
        `${bot.name} (${bot.role}) separou o próximo passo a partir das instruções do bot.`,
      ].join('\n'),
    });
  }

  const reply = `Registrei o pedido. ${
    bot.name
  } segue a partir daqui: ${text.trim()}`;
  return {
    author: 'bot',
    text: reply,
    attachments: [],
    reactions: [],
    activity,
    artifacts,
    parts: [{ text: reply }],
  };
};
