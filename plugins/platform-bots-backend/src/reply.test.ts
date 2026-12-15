import type { PlatformBot } from '@devex-kit/backstage-plugin-platform-bots-common';
import { draftReply } from './reply';

const bot: PlatformBot = {
  id: 'deploy-bot',
  name: 'Deploy',
  role: 'Release',
  description: 'd',
  instructions: 'i',
  model: 'grok-4',
  status: 'active',
  tools: [],
  unreadCount: 0,
  groupId: 'entrega',
};

describe('draftReply', () => {
  it('returns a readable activity stream and a registered reply', () => {
    const reply = draftReply(bot, 'ping');
    expect(reply.text).toContain('Registrei o pedido');
    expect(reply.activity.map(event => event.label)).toEqual([
      'Pesquisando',
      'Consultou a memória',
    ]);
    expect(reply.artifacts).toHaveLength(0);
    expect(reply.activity[0]?.technical).toContain('catalog.search');
  });

  it('attaches a report artifact when the message asks for one', () => {
    const reply = draftReply(bot, 'gera um relatório do promote');
    expect(reply.activity.map(event => event.label)).toContain(
      'Criou o relatório',
    );
    expect(reply.artifacts[0]?.title).toBe('resumo.md');
    expect(reply.artifacts[0]?.body).toContain('gera um relatório do promote');
  });
});

it.each([
  ['Log: Checkout.test.tsx received 401 Unauthorized', 'HTTP 401'],
  ['Log: ETIMEDOUT', 'tempo de espera'],
  ['Log: exit 1', 'não permite identificar'],
  ['', 'não permite identificar'],
])(
  'uses the provided evidence for a simulated investigation (%s)',
  (log, expected) => {
    const text = `Investigue a falha de web (#3).\n${log}`;
    const result = draftReply(bot, text);
    expect(result.text).toContain(expected);
    expect(result.artifacts[0].body).toContain(text);
    expect(result.artifacts[0].body).toContain(expected);
    expect(draftReply({ ...bot, id: 'docs-bot' }, text).artifacts).toEqual([]);
  },
);
