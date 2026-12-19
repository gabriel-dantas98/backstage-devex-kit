import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type {
  ChatMessage,
  PlatformBot,
  SendMessageResponse,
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
  mediaBase: async () => 'http://bots.test/api/platform-bots',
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
    expect(panel).toHaveFocus();

    await userEvent.keyboard('{Escape}');
    expect(screen.queryByTestId('bot-info-panel')).not.toBeInTheDocument();
  });

  it('does not paint a reply onto the bot selected afterwards', async () => {
    let resolveSend: (value: SendMessageResponse) => void = () => undefined;
    const custo: PlatformBot = {
      ...deploy,
      id: 'cost-bot',
      name: 'Custo',
      role: 'FinOps',
      groupId: 'finops',
    };
    const api: PlatformBotsApi = {
      ...client,
      listWorkspace: async () => ({
        items: [deploy, custo],
        groups: [
          { id: 'entrega', name: 'Entrega' },
          { id: 'finops', name: 'FinOps' },
        ],
      }),
      listMessages: async id => ({
        items: id === 'deploy-bot' ? thread : [],
      }),
      markRead: async id => (id === 'cost-bot' ? custo : deploy),
      sendMessage: () =>
        new Promise(resolve => {
          resolveSend = resolve;
        }),
    };
    render(<BotsWorkspace client={api} />);
    expect(await screen.findByText('Criou o relatório')).toBeInTheDocument();
    await userEvent.type(
      screen.getByRole('textbox', { name: 'Mensagem' }),
      'ping',
    );
    await userEvent.click(screen.getByRole('button', { name: 'Enviar' }));
    await userEvent.click(screen.getByTestId('bot-cost-bot'));
    expect(
      await screen.findByText(/Pronto para falar com Custo/),
    ).toBeInTheDocument();

    const leaked: SendMessageResponse = {
      userMessage: {
        id: 'u-late',
        botId: 'deploy-bot',
        author: 'user',
        text: 'ping',
        createdAt: '2026-12-09T00:00:00.000Z',
        attachments: [],
        reactions: [],
        activity: [],
        artifacts: [],
      },
      botMessage: {
        id: 'b-late',
        botId: 'deploy-bot',
        author: 'bot',
        text: 'Registrei o pedido. vazou',
        createdAt: '2026-12-09T00:00:01.000Z',
        attachments: [],
        reactions: [],
        activity: [],
        artifacts: [],
      },
    };
    await act(async () => {
      resolveSend(leaked);
      await Promise.resolve();
    });
    expect(screen.queryByText(/vazou/)).not.toBeInTheDocument();
  });

  it('keeps the reply if you leave and come back before it arrives', async () => {
    let resolveSend: (value: SendMessageResponse) => void = () => undefined;
    const custo: PlatformBot = {
      ...deploy,
      id: 'cost-bot',
      name: 'Custo',
      role: 'FinOps',
      groupId: 'finops',
    };
    const api: PlatformBotsApi = {
      ...client,
      listWorkspace: async () => ({
        items: [deploy, custo],
        groups: [
          { id: 'entrega', name: 'Entrega' },
          { id: 'finops', name: 'FinOps' },
        ],
      }),
      listMessages: async id => ({
        items: id === 'deploy-bot' ? thread : [],
      }),
      markRead: async id => (id === 'cost-bot' ? custo : deploy),
      sendMessage: () =>
        new Promise(resolve => {
          resolveSend = resolve;
        }),
    };
    render(<BotsWorkspace client={api} />);
    expect(await screen.findByText('Criou o relatório')).toBeInTheDocument();
    await userEvent.type(
      screen.getByRole('textbox', { name: 'Mensagem' }),
      'ping',
    );
    await userEvent.click(screen.getByRole('button', { name: 'Enviar' }));
    await userEvent.click(screen.getByTestId('bot-cost-bot'));
    await userEvent.click(screen.getByTestId('bot-deploy-bot'));
    expect(await screen.findByText('Criou o relatório')).toBeInTheDocument();
    expect(screen.queryByText(/de volta/)).not.toBeInTheDocument();

    const late: SendMessageResponse = {
      userMessage: {
        id: 'u-back',
        botId: 'deploy-bot',
        author: 'user',
        text: 'ping',
        createdAt: '2026-12-09T00:00:00.000Z',
        attachments: [],
        reactions: [],
        activity: [],
        artifacts: [],
      },
      botMessage: {
        id: 'b-back',
        botId: 'deploy-bot',
        author: 'bot',
        text: 'Registrei o pedido. de volta',
        createdAt: '2026-12-09T00:00:01.000Z',
        attachments: [],
        reactions: [],
        activity: [],
        artifacts: [],
      },
    };
    await act(async () => {
      resolveSend(late);
      await Promise.resolve();
    });
    expect(await screen.findByText(/de volta/)).toBeInTheDocument();
  });

  it('keeps the composer locked when you return before the send finishes', async () => {
    let resolveSend: (value: SendMessageResponse) => void = () => undefined;
    const custo: PlatformBot = {
      ...deploy,
      id: 'cost-bot',
      name: 'Custo',
      role: 'FinOps',
      groupId: 'finops',
    };
    const api: PlatformBotsApi = {
      ...client,
      listWorkspace: async () => ({
        items: [deploy, custo],
        groups: [
          { id: 'entrega', name: 'Entrega' },
          { id: 'finops', name: 'FinOps' },
        ],
      }),
      listMessages: async id => ({
        items: id === 'deploy-bot' ? thread : [],
      }),
      markRead: async id => (id === 'cost-bot' ? custo : deploy),
      sendMessage: () =>
        new Promise(resolve => {
          resolveSend = resolve;
        }),
    };
    render(<BotsWorkspace client={api} />);
    expect(await screen.findByText('Criou o relatório')).toBeInTheDocument();
    await userEvent.type(
      screen.getByRole('textbox', { name: 'Mensagem' }),
      'ping',
    );
    await userEvent.click(screen.getByRole('button', { name: 'Enviar' }));
    expect(screen.getByRole('textbox', { name: 'Mensagem' })).toBeDisabled();

    await userEvent.click(screen.getByTestId('bot-cost-bot'));
    expect(
      await screen.findByText(/Pronto para falar com Custo/),
    ).toBeInTheDocument();
    expect(screen.getByRole('textbox', { name: 'Mensagem' })).toBeEnabled();

    await userEvent.click(screen.getByTestId('bot-deploy-bot'));
    expect(await screen.findByText('Criou o relatório')).toBeInTheDocument();
    expect(screen.getByRole('textbox', { name: 'Mensagem' })).toBeDisabled();

    await act(async () => {
      resolveSend({
        userMessage: {
          id: 'u-lock',
          botId: 'deploy-bot',
          author: 'user',
          text: 'ping',
          createdAt: '2026-12-09T00:00:00.000Z',
          attachments: [],
          reactions: [],
          activity: [],
          artifacts: [],
        },
        botMessage: {
          id: 'b-lock',
          botId: 'deploy-bot',
          author: 'bot',
          text: 'Registrei o pedido. liberou',
          createdAt: '2026-12-09T00:00:01.000Z',
          attachments: [],
          reactions: [],
          activity: [],
          artifacts: [],
        },
      });
      await Promise.resolve();
    });
    expect(await screen.findByText(/liberou/)).toBeInTheDocument();
    expect(screen.getByRole('textbox', { name: 'Mensagem' })).toBeEnabled();
  });

  it('keeps the draft and shows the error when send fails', async () => {
    const api: PlatformBotsApi = {
      ...client,
      sendMessage: async () => {
        throw new Error('não enviou');
      },
    };
    render(<BotsWorkspace client={api} />);
    expect(await screen.findByText('Criou o relatório')).toBeInTheDocument();
    await userEvent.type(
      screen.getByRole('textbox', { name: 'Mensagem' }),
      'ping',
    );
    await userEvent.click(screen.getByRole('button', { name: 'Enviar' }));
    expect(await screen.findByText('não enviou')).toBeInTheDocument();
    expect(screen.getByRole('textbox', { name: 'Mensagem' })).toHaveValue(
      'ping',
    );
  });

  it('creates a bot and opens its empty chat', async () => {
    const created: PlatformBot[] = [];
    const api: PlatformBotsApi = {
      ...client,
      listWorkspace: async () => ({
        items: [deploy, ...created],
        groups: [
          { id: 'entrega', name: 'Entrega' },
          { id: 'meus', name: 'Meus bots' },
        ],
      }),
      createBot: async input => {
        const bot: PlatformBot = {
          ...deploy,
          id: 'bot-new',
          name: input.name,
          role: input.role,
          instructions: input.instructions,
          groupId: 'meus',
        };
        created.push(bot);
        return bot;
      },
      listMessages: async id => ({
        items: id === 'deploy-bot' ? thread : [],
      }),
      markRead: async id => created.find(bot => bot.id === id) ?? deploy,
    };
    render(<BotsWorkspace client={api} />);
    expect(await screen.findByText('Criou o relatório')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Novo bot' }));
    await userEvent.type(
      screen.getByRole('textbox', { name: 'Nome' }),
      'Auditor',
    );
    await userEvent.type(
      screen.getByRole('textbox', { name: 'Cargo' }),
      'Segurança',
    );
    await userEvent.type(
      screen.getByRole('textbox', { name: 'Instruções' }),
      'Revisa permissões novas.',
    );
    await userEvent.click(screen.getByRole('button', { name: 'Criar bot' }));
    expect(
      await screen.findByText(/Pronto para falar com Auditor/),
    ).toBeInTheDocument();
  });

  it('reports a memory delete failure and leaves the note', async () => {
    const api: PlatformBotsApi = {
      ...client,
      deleteMemory: async () => {
        throw new Error('não apagou');
      },
    };
    render(<BotsWorkspace client={api} />);
    expect(await screen.findByText('Criou o relatório')).toBeInTheDocument();
    await userEvent.click(screen.getByTestId('open-bot-info'));
    expect(await screen.findByText(/promote na sexta/)).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Apagar' }));
    expect(await screen.findByText('não apagou')).toBeInTheDocument();
    expect(screen.getByText(/promote na sexta/)).toBeInTheDocument();
  });

  it('reverts a routine switch when the save fails', async () => {
    const api: PlatformBotsApi = {
      ...client,
      listRoutines: async () => ({
        items: [
          {
            id: 'rot-1',
            botId: 'deploy-bot',
            name: 'Janela de sexta',
            scheduleLabel: 'Sexta, 16:00',
            prompt: 'Lista promotes.',
            enabled: true,
          },
        ],
      }),
      setRoutineEnabled: async () => {
        throw new Error('não salvou');
      },
    };
    render(<BotsWorkspace client={api} />);
    expect(await screen.findByText('Criou o relatório')).toBeInTheDocument();
    await userEvent.click(screen.getByTestId('open-bot-info'));
    const toggle = await screen.findByRole('switch', {
      name: 'Janela de sexta',
    });
    expect(toggle).toBeChecked();
    await userEvent.click(toggle);
    expect(await screen.findByText('não salvou')).toBeInTheDocument();
    expect(toggle).toBeChecked();
  });
});

it.each([true, false])(
  'warns about an unavailable draft target without fetching cluster history (agent present: %s)',
  async present => {
    const agent: PlatformBot = {
      ...deploy,
      id: 'kagent:inspector',
      name: 'Inspector',
      runtime: 'discovery',
      status: 'unknown',
    };
    const api: PlatformBotsApi = {
      ...client,
      listWorkspace: async () => ({
        items: present ? [agent] : [],
        groups: [{ id: 'entrega', name: 'Entrega' }],
        cluster: {
          configured: true,
          reachable: true,
          clusterName: 'test',
          pods: [],
          agents: [],
          harnesses: [],
        },
      }),
      listMessages: jest.fn(),
      markRead: jest.fn(),
      sendMessage: jest.fn(),
    };
    render(
      <BotsWorkspace
        client={api}
        initialDraft={{ botId: deploy.id, text: 'Investigate' }}
      />,
    );
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Bot indisponível. O pedido não foi enviado.',
    );
    expect(
      screen.getByText(
        present ? 'Somente leitura' : 'Nenhum agente no cluster',
      ),
    ).toBeVisible();
    expect(api.listMessages).not.toHaveBeenCalled();
    expect(api.markRead).not.toHaveBeenCalled();
    expect(api.sendMessage).not.toHaveBeenCalled();
  },
);
