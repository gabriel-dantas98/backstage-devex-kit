import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { ChatMessage } from '@devex-kit/backstage-plugin-platform-bots-common';
import { MessageParts } from './MessageParts';

const message: ChatMessage = {
  id: 'm-rich',
  botId: 'deploy-bot',
  author: 'bot',
  text: 'resumo',
  createdAt: '2026-12-08T18:44:00.000Z',
  attachments: [],
  reactions: [],
  activity: [],
  artifacts: [],
  parts: [
    { text: 'Veja [ok](https://example.com/a) e [ruim](javascript:alert(1)).' },
    {
      data: { name: 'k8s_get_resources', args: {} },
      metadata: { 'kagent.dev/a2a/part-type': 'function_call' },
    },
    { data: { type: 'nope' } },
    {
      data: {
        type: 'ui',
        version: 1,
        root: {
          type: 'button',
          label: 'Pedir ok',
          action: { type: 'deploy.request_approval', payload: { build: '1' } },
        },
      },
    },
  ],
};

describe('MessageParts', () => {
  it('maps text, tool calls, unknown data and button actions', async () => {
    const onAction = jest.fn();
    render(
      <MessageParts
        message={message}
        streaming={false}
        mediaBase="http://bots.test/api/platform-bots"
        onOpenArtifact={() => undefined}
        onAction={onAction}
      />,
    );
    const link = screen.getByRole('link', { name: 'ok' });
    expect(link).toHaveAttribute('rel', 'noopener noreferrer');
    expect(screen.getByText('ruim').closest('a')).toBeNull();
    expect(screen.getByText(/k8s_get_resources/)).toBeVisible();
    expect(screen.getByText('Parte de dados desconhecida')).toBeVisible();
    await userEvent.click(screen.getByRole('button', { name: 'Pedir ok' }));
    expect(onAction).toHaveBeenCalledWith(
      { type: 'deploy.request_approval', payload: { build: '1' } },
      'Pedir ok',
    );
  });
});
