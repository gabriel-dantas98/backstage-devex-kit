import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type {
  ChatMessage,
  PlatformBot,
} from '@devex-kit/backstage-plugin-platform-bots-common';
import { ChatThread } from './ChatThread';

const bot: PlatformBot = {
  id: 'deploy-bot',
  name: 'Deploy',
  role: 'Release',
  description: '',
  instructions: 'Produção só na sexta.',
  model: 'grok-4',
  status: 'active',
  tools: [],
  unreadCount: 0,
  groupId: 'entrega',
};

const messages: ChatMessage[] = [
  {
    id: 'm1',
    botId: 'deploy-bot',
    author: 'user',
    text: 'Promove o build 1842?',
    createdAt: '2026-12-08T18:40:00.000Z',
    attachments: [{ id: 'f1', name: 'nota.txt', mediaType: 'text/plain' }],
    reactions: [],
    activity: [],
    artifacts: [],
  },
  {
    id: 'm2',
    botId: 'deploy-bot',
    author: 'bot',
    text: 'Deixei o plano no relatório.',
    createdAt: '2026-12-08T18:42:00.000Z',
    attachments: [],
    reactions: [{ emoji: '👍', count: 1, reactedByMe: false }],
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
    artifacts: [
      {
        id: 'art-1',
        title: 'promote-1842.md',
        kind: 'markdown',
        body: '# Promote 1842',
      },
    ],
  },
];

describe('ChatThread', () => {
  it('shows the activity stream, opens details and an artifact', async () => {
    const onOpenArtifact = jest.fn();
    const onOpenInfo = jest.fn();
    const onReact = jest.fn();
    render(
      <ChatThread
        bot={bot}
        messages={messages}
        onSend={async () => undefined}
        onReact={onReact}
        onOpenArtifact={onOpenArtifact}
        onOpenInfo={onOpenInfo}
      />,
    );

    expect(screen.getByText('Pesquisando')).toBeInTheDocument();
    expect(screen.getByText('Criou o relatório')).toBeInTheDocument();
    expect(screen.getByText('nota.txt')).toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: 'Detalhes' }));
    expect(screen.getByText(/catalog.search/)).toBeInTheDocument();

    await userEvent.click(
      screen.getByRole('button', { name: 'promote-1842.md' }),
    );
    expect(onOpenArtifact).toHaveBeenCalledWith(messages[1]?.artifacts[0]);

    await userEvent.click(
      screen.getByRole('button', { name: /Reagir com 👍/ }),
    );
    expect(onReact).toHaveBeenCalledWith('m2', '👍');

    await userEvent.click(screen.getByTestId('open-bot-info'));
    expect(onOpenInfo).toHaveBeenCalled();
  });

  it('moves the header avatar from thinking to responding', () => {
    const props = {
      bot,
      messages,
      onSend: jest.fn(),
      onReact: () => undefined,
      onOpenArtifact: () => undefined,
      onOpenInfo: () => undefined,
    };
    const { rerender } = render(<ChatThread {...props} pending />);
    expect(document.querySelector('.pb-chat-head svg')).toHaveAttribute(
      'data-state',
      'thinking',
    );
    rerender(<ChatThread {...props} streamingMessageId="m2" />);
    expect(document.querySelector('.pb-chat-head svg')).toHaveAttribute(
      'data-state',
      'responding',
    );
  });

  it('sends the draft from the composer', async () => {
    const onSend = jest.fn().mockResolvedValue(undefined);
    render(
      <ChatThread
        bot={bot}
        messages={[]}
        onSend={onSend}
        onReact={() => undefined}
        onOpenArtifact={() => undefined}
        onOpenInfo={() => undefined}
      />,
    );

    expect(
      screen.getByText(/Pronto para falar com Deploy/),
    ).toBeInTheDocument();
    await userEvent.type(
      screen.getByRole('textbox', { name: 'Mensagem' }),
      'ping',
    );
    await userEvent.click(screen.getByRole('button', { name: 'Enviar' }));
    expect(onSend).toHaveBeenCalledWith('ping', []);
  });
});
