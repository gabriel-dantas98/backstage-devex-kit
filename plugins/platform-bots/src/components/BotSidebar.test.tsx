import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { PlatformBot } from '@devex-kit/backstage-plugin-platform-bots-common';
import { BotSidebar } from './BotSidebar';

const deploy: PlatformBot = {
  id: 'deploy-bot',
  name: 'Deploy',
  role: 'Release',
  description: 'Promove builds',
  instructions: '',
  model: 'grok-4',
  status: 'active',
  tools: [],
  unreadCount: 0,
  groupId: 'entrega',
};

const custo: PlatformBot = {
  ...deploy,
  id: 'cost-bot',
  name: 'Custo',
  role: 'FinOps',
  description: 'Digest de custo',
  status: 'paused',
  unreadCount: 2,
  groupId: 'finops',
};

describe('BotSidebar', () => {
  it('lists groups, roles, unread and selects a bot', async () => {
    const onSelect = jest.fn();
    const onCreate = jest.fn();
    render(
      <BotSidebar
        groups={[
          { id: 'entrega', name: 'Entrega' },
          { id: 'finops', name: 'FinOps' },
        ]}
        bots={[deploy, custo]}
        selectedId="deploy-bot"
        onSelect={onSelect}
        onCreate={onCreate}
      />,
    );

    expect(screen.getByText('Entrega')).toBeInTheDocument();
    expect(screen.getByText('Release')).toBeInTheDocument();
    expect(screen.getByText('2')).toHaveAttribute('aria-hidden', 'true');

    await userEvent.click(screen.getByTestId('bot-cost-bot'));
    expect(onSelect).toHaveBeenCalledWith('cost-bot');

    await userEvent.click(screen.getByRole('button', { name: 'Novo bot' }));
    expect(onCreate).toHaveBeenCalled();
  });

  it('filters the list', async () => {
    render(
      <BotSidebar
        groups={[
          { id: 'entrega', name: 'Entrega' },
          { id: 'finops', name: 'FinOps' },
        ]}
        bots={[deploy, custo]}
        onSelect={() => undefined}
        onCreate={() => undefined}
      />,
    );

    await userEvent.type(
      screen.getByRole('searchbox', { name: 'Buscar bots' }),
      'fin',
    );
    expect(screen.queryByTestId('bot-deploy-bot')).not.toBeInTheDocument();
    expect(screen.getByTestId('bot-cost-bot')).toBeInTheDocument();
  });
});
