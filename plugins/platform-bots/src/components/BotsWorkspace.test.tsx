import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type {
  ChatMessage,
  PlatformBot,
} from '@devex-kit/backstage-plugin-platform-bots-common';
import type { PlatformBotsApi } from '../api/PlatformBotsClient';
import { BotsWorkspace } from './BotsWorkspace';

const deploy: PlatformBot = {
  id: 'deploy-bot',
  name: 'Deploy',
  role: 'Release',
  description: 'Promove builds',
  instructions: 'Produção só na sexta, depois das 16h.',
  model: 'grok-4',
  status: 'active',
  tools: [],
  unreadCount: 0,
  groupId: 'entrega',
};

const thread: ChatMessage[] = [
  {
    id: 'm2',
    botId: 'deploy-bot',
    author: 'bot',
    text: 'Deixei o plano no relatório.',
    createdAt: '2026-12-08T18:42:00.000Z',
    attachments: [],
    reactions: [],
    activity: [
      {
        id: 'a1',
        label: 'Pesquisando',
        detail: '3 fontes',
        status: 'done',
        technical: 'catalog.search q="payments-api"',
      },
      {
        id: 'a2',
        label: 'Criou o relatório',
        detail: 'promote-1842.md',
        status: 'done',
      },
    ],
    artifacts: [],
  },
];

const client: PlatformBotsApi = {
  listWorkspace: async () => ({
    items: [deploy],
    groups: [{ id: 'entrega', name: 'Entrega' }],
  }),
  createBot: async input => ({
    ...deploy,
    id: 'bot-new',
    name: input.name,
    role: input.role,
    instructions: input.instructions,
  }),
  listMessages: async () => ({ items: thread }),
  sendMessage: async (_botId, input) => ({
    userMessage: {
      id: 'u-new',
      botId: 'deploy-bot',
      author: 'user',
      text: input.text,
      createdAt: '2026-12-09T00:00:00.000Z',
      attachments: [],
      reactions: [],
      activity: [],
      artifacts: [],
    },
    botMessage: {
      id: 'b-new',
      botId: 'deploy-bot',
      author: 'bot',
      text: `Registrei o pedido. Deploy segue a partir daqui: ${input.text}`,
      createdAt: '2026-12-09T00:00:01.000Z',
      attachments: [],
      reactions: [],
      activity: [
        {
          id: 'a-new',
          label: 'Pesquisando',
          detail: 'catálogo e pipelines',
          status: 'done',
          technical: 'catalog.search q="ping"',
        },
      ],
      artifacts: [],
    },
  }),
  toggleReaction: async () => thread[0]!,
  markRead: async () => deploy,
  listMemory: async () => ({
    items: [
      {
        id: 'mem-1',
        botId: 'deploy-bot',
        text: 'Produção só recebe promote na sexta.',
        createdAt: '2026-11-02T15:00:00.000Z',
      },
    ],
  }),
  deleteMemory: async () => undefined,
  listRoutines: async () => ({ items: [] }),
  setRoutineEnabled: async () => {
    throw new Error('unused');
  },
  listConnections: async () => ({ items: [] }),
};

describe('BotsWorkspace', () => {
  it('opens a bot, sends a message, shows activity and the info panel', async () => {
    render(<BotsWorkspace client={client} />);

    expect(await screen.findByText('Criou o relatório')).toBeInTheDocument();
    expect(screen.getByTestId('activity-stream')).toBeInTheDocument();

    await userEvent.type(
      screen.getByRole('textbox', { name: 'Mensagem' }),
      'ping',
    );
    await userEvent.click(screen.getByRole('button', { name: 'Enviar' }));
    expect(await screen.findByText(/Registrei o pedido/)).toBeInTheDocument();
    expect(screen.getAllByText('Pesquisando').length).toBeGreaterThan(1);

    await userEvent.click(screen.getByTestId('open-bot-info'));
    const panel = await screen.findByTestId('bot-info-panel');
    expect(panel).toHaveTextContent('Instruções');
    expect(panel).toHaveTextContent('sexta');
    expect(await screen.findByText(/promote na sexta/)).toBeInTheDocument();
  });
});
