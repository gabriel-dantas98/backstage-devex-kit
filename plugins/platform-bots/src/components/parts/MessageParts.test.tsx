import { act, render, screen } from '@testing-library/react';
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

  it('renders a raw gif and png', () => {
    render(
      <MessageParts
        message={{
          ...message,
          parts: [
            { raw: 'R0lGODlhAQABAAAAACw=', mediaType: 'image/gif' },
            { raw: 'iVBORw0KGgo=', mediaType: 'image/png' },
          ],
        }}
        streaming={false}
        mediaBase="http://bots.test/api/platform-bots"
        onOpenArtifact={() => undefined}
      />,
    );
    const images = document.querySelectorAll('img');
    expect(images).toHaveLength(2);
    expect(images[0]).toHaveAttribute(
      'src',
      'data:image/gif;base64,R0lGODlhAQABAAAAACw=',
    );
    expect(images[1]).toHaveAttribute(
      'src',
      'data:image/png;base64,iVBORw0KGgo=',
    );
    expect(screen.queryByText('Media URL blocked')).toBeNull();
  });

  it('shows the executable_code body and hides the streaming caret', () => {
    jest.useFakeTimers();
    render(
      <MessageParts
        message={{
          ...message,
          parts: [
            { text: 'streaming' },
            {
              data: { language: 'PYTHON', code: 'print(1)' },
              metadata: { 'kagent.dev/a2a/part-type': 'executable_code' },
            },
          ],
        }}
        streaming
        mediaBase=""
        onOpenArtifact={() => undefined}
      />,
    );
    expect(screen.getByText('print(1)')).toBeVisible();
    expect(document.querySelector('script')).toBeNull();
    expect(document.querySelector('.pb-caret')).toHaveAttribute(
      'aria-hidden',
      'true',
    );
    act(() => {
      jest.advanceTimersByTime(1000);
    });
    expect(document.querySelector('.pb-caret')).toBeNull();
    jest.useRealTimers();
  });
});
