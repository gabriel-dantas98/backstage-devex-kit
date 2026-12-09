import { render, screen } from '@testing-library/react';
import { BotsList } from './BotsList';

describe('BotsList', () => {
  it('renders bots', () => {
    render(
      <BotsList
        bots={[
          { id: 'a', name: 'Deploy bot', description: 'd', status: 'active' },
        ]}
      />,
    );
    expect(screen.getByText('Deploy bot')).toBeInTheDocument();
    expect(screen.getByText('active')).toBeInTheDocument();
    expect(screen.getByText('never')).toBeInTheDocument();
  });

  it('renders empty state', () => {
    render(<BotsList bots={[]} />);
    expect(screen.getByText('No bots yet')).toBeInTheDocument();
  });
});
