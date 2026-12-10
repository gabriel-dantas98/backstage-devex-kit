import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { grantsFor } from '@devex-kit/backstage-plugin-platform-bots-common';
import type {
  BotConnection,
  BotMemory,
  BotRoutine,
  PlatformBot,
} from '@devex-kit/backstage-plugin-platform-bots-common';
import { BotInfoPanel } from './BotInfoPanel';

const bot: PlatformBot = {
  id: 'deploy-bot',
  name: 'Deploy',
  role: 'Release',
  description: '',
  instructions: 'Produção só na sexta, depois das 16h.',
  model: 'grok-4',
  status: 'active',
  tools: grantsFor(['catalog.search']),
  unreadCount: 0,
  groupId: 'entrega',
  lastRunAt: '2026-12-08T18:42:00.000Z',
};

const memories: BotMemory[] = [
  {
    id: 'mem-1',
    botId: 'deploy-bot',
    text: 'payments-api pertence ao time de pagamentos.',
    createdAt: '2026-11-12T15:00:00.000Z',
  },
];

const routines: BotRoutine[] = [
  {
    id: 'rot-1',
    botId: 'deploy-bot',
    name: 'Janela de sexta',
    scheduleLabel: 'Sexta, 16:00',
    prompt: 'Lista o que está pronto para promover.',
    enabled: true,
  },
];

const connections: BotConnection[] = [
  {
    id: 'con-1',
    botId: 'deploy-bot',
    name: 'GitHub',
    kind: 'Repositórios',
    status: 'connected',
  },
];

describe('BotInfoPanel', () => {
  it('shows instructions, model, tools, memory, routines and connections', async () => {
    const onSearchMemory = jest.fn();
    const onDeleteMemory = jest.fn();
    const onToggleRoutine = jest.fn();
    render(
      <BotInfoPanel
        bot={bot}
        memories={memories}
        routines={routines}
        connections={connections}
        memoryQuery=""
        onSearchMemory={onSearchMemory}
        onDeleteMemory={onDeleteMemory}
        onToggleRoutine={onToggleRoutine}
        onClose={() => undefined}
      />,
    );

    expect(screen.getByText('Instruções')).toBeInTheDocument();
    expect(screen.getByText(/sexta, depois das 16h/)).toBeInTheDocument();
    expect(screen.getByText('Grok 4')).toBeInTheDocument();
    expect(screen.getByText('Catálogo')).toBeInTheDocument();
    expect(screen.getByText(/time de pagamentos/)).toBeInTheDocument();
    expect(screen.getByText('GitHub')).toBeInTheDocument();
    expect(screen.getByText('Conectado')).toBeInTheDocument();

    await userEvent.type(
      screen.getByRole('searchbox', { name: 'Buscar memória' }),
      'pay',
    );
    expect(onSearchMemory).toHaveBeenCalled();

    await userEvent.click(screen.getByRole('button', { name: 'Apagar' }));
    expect(onDeleteMemory).toHaveBeenCalledWith('mem-1');

    await userEvent.click(
      screen.getByRole('switch', { name: 'Janela de sexta' }),
    );
    expect(onToggleRoutine).toHaveBeenCalledWith('rot-1', false);
  });
});
