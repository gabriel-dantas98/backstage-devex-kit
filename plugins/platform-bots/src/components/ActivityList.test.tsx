import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { ActivityEvent } from '@devex-kit/backstage-plugin-platform-bots-common';
import { ActivityList } from './ActivityList';

const events: ActivityEvent[] = [
  {
    id: 'a1',
    label: 'Pesquisando',
    detail: '3 fontes no catálogo',
    status: 'done',
    technical: 'catalog.search q="payments-api"',
  },
  {
    id: 'a2',
    label: 'Criou o relatório',
    detail: 'promote-1842.md',
    status: 'done',
  },
];

describe('ActivityList', () => {
  it('renders readable steps and hides technical details until asked', async () => {
    render(<ActivityList events={events} />);
    expect(screen.getByTestId('activity-stream')).toBeInTheDocument();
    expect(screen.getByText('Pesquisando')).toBeInTheDocument();
    expect(screen.getByText('Criou o relatório')).toBeInTheDocument();
    expect(screen.queryByText(/catalog.search/)).not.toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: 'Detalhes' }));
    expect(screen.getByText(/catalog.search/)).toBeInTheDocument();
  });

  it('renders nothing without events', () => {
    const { container } = render(<ActivityList events={[]} />);
    expect(container).toBeEmptyDOMElement();
  });
});
