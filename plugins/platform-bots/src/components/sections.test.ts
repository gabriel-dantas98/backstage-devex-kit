import type { PlatformBot } from '@devex-kit/backstage-plugin-platform-bots-common';
import { filterBots, sectionsFor, statusLabel } from './sections';

const bot = (
  patch: Partial<PlatformBot> & Pick<PlatformBot, 'id' | 'name' | 'groupId'>,
): PlatformBot => ({
  role: 'Cargo',
  description: '',
  instructions: '',
  model: 'grok-4',
  status: 'active',
  tools: [],
  unreadCount: 0,
  ...patch,
});

describe('bot sections', () => {
  const bots = [
    bot({
      id: 'deploy-bot',
      name: 'Deploy',
      role: 'Release',
      groupId: 'entrega',
    }),
    bot({ id: 'cost-bot', name: 'Custo', role: 'FinOps', groupId: 'finops' }),
  ];

  it('groups bots and drops empty groups', () => {
    const sections = sectionsFor(
      [
        { id: 'entrega', name: 'Entrega' },
        { id: 'finops', name: 'FinOps' },
        { id: 'vazio', name: 'Vazio' },
      ],
      bots,
    );
    expect(sections.map(section => section.name)).toEqual([
      'Entrega',
      'FinOps',
    ]);
    expect(sections[0]?.bots.map(item => item.id)).toEqual(['deploy-bot']);
  });

  it('filters by name and role', () => {
    expect(filterBots(bots, 'fin').map(item => item.id)).toEqual(['cost-bot']);
    expect(filterBots(bots, '   ')).toHaveLength(2);
  });

  it('puts unknown groups under Outros', () => {
    const sections = sectionsFor([], bots);
    expect(sections.map(section => section.id)).toEqual(['outros']);
  });

  it('labels every status', () => {
    expect(statusLabel('active')).toBe('Ativo');
    expect(statusLabel('paused')).toBe('Pausado');
    expect(statusLabel('error')).toBe('Com erro');
  });
});
