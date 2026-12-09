import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { z } from 'zod';
import { GenerativeUi } from './registry';

const card = {
  type: 'ui',
  version: 1,
  root: {
    type: 'card',
    title: 'Confirm',
    children: [
      {
        type: 'button',
        label: 'Ask owner',
        action: { type: 'deploy.request_approval', payload: { build: '1842' } },
      },
      { type: 'mystery', label: 'nope' },
      { type: 'stat' },
    ],
  },
};

describe('GenerativeUi', () => {
  it('renders a button action as data and falls back for unknown or invalid nodes', async () => {
    const onAction = jest.fn();
    render(<GenerativeUi spec={card} onAction={onAction} />);
    expect(screen.getByRole('heading', { name: 'Confirm' })).toBeVisible();
    await userEvent.click(screen.getByRole('button', { name: 'Ask owner' }));
    expect(onAction).toHaveBeenCalledWith(
      { type: 'deploy.request_approval', payload: { build: '1842' } },
      'Ask owner',
    );
    expect(window).not.toHaveProperty('hacked');
    expect(screen.getByText('Unknown component: mystery')).toBeVisible();
    expect(screen.getByText('Invalid component')).toBeVisible();
  });

  it('lets a consumer replace or add a component', () => {
    render(
      <GenerativeUi
        spec={{
          type: 'ui',
          version: 1,
          root: { type: 'note', text: 'hello from an extension' },
        }}
        extensions={[
          {
            type: 'note',
            schema: z.object({
              type: z.literal('note'),
              text: z.string(),
            }),
            render: ctx => <p>{(ctx.node as { text: string }).text}</p>,
          },
        ]}
      />,
    );
    expect(screen.getByText('hello from an extension')).toBeVisible();
  });

  it('does not eval or inject html', async () => {
    const onAction = jest.fn();
    render(
      <GenerativeUi
        spec={{
          type: 'ui',
          version: 1,
          root: {
            type: 'button',
            label: 'Run',
            action: { type: 'eval', payload: { code: 'window.hacked = true' } },
          },
        }}
        onAction={onAction}
      />,
    );
    await userEvent.click(screen.getByRole('button', { name: 'Run' }));
    expect(onAction).toHaveBeenCalledWith(
      { type: 'eval', payload: { code: 'window.hacked = true' } },
      'Run',
    );
    expect((window as { hacked?: boolean }).hacked).toBeUndefined();
  });
});
