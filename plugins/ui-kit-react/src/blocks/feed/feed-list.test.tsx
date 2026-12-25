import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { FeedList, type FeedListProps } from './feed-list';
import type { FeedRow } from './sections';

const row = (key: string, over: Partial<FeedRow> = {}): FeedRow => ({
  key,
  title: `Item ${key}`,
  reason: 'For all of engineering',
  source: 'Pipelines',
  demo: false,
  tone: 'neutral',
  ...over,
});
const none = { needsYou: [], yourServices: [], engineering: [] };
const show = (props: Partial<FeedListProps>) =>
  render(
    <MemoryRouter>
      <FeedList sections={none} {...props} />
    </MemoryRouter>,
  );

it('shows why an item is there, its source, its time and its action', () => {
  show({
    sections: {
      ...none,
      needsYou: [
        row('1', {
          reason: 'Your team owns payments-api',
          occurredAt: '2026-12-08T10:12:00Z',
          demo: true,
          action: {
            label: 'Review',
            href: '/ui-kit/pipelines',
            external: false,
          },
        }),
      ],
    },
  });
  const section = within(screen.getByRole('region', { name: 'Needs you' }));
  expect(section.getByText('Your team owns payments-api')).toBeInTheDocument();
  expect(section.getByText('Pipelines')).toBeInTheDocument();
  expect(section.getByText('Demo data')).toBeInTheDocument();
  expect(section.getByText(/Dec 8, 2026/)).toBeInTheDocument();
  expect(section.getByRole('link', { name: 'Review: Item 1' })).toHaveAttribute(
    'href',
    '/ui-kit/pipelines',
  );
});

it('shows five items, then more on request', async () => {
  show({
    sections: { ...none, engineering: [...'abcdefg'].map(key => row(key)) },
  });
  expect(screen.getAllByRole('listitem')).toHaveLength(5);
  await userEvent.click(
    screen.getByRole('button', { name: 'Show more in Across engineering' }),
  );
  expect(screen.getAllByRole('listitem')).toHaveLength(7);
  expect(screen.queryByRole('button')).not.toBeInTheDocument();
});

it('only says caught up when nothing is loading, failed or missing', () => {
  const { unmount } = show({});
  expect(screen.getByText("You're all caught up")).toBeInTheDocument();
  unmount();
  for (const props of [
    { loading: ['Pipelines'] },
    { failed: ['Pipelines'] },
    { incomplete: true },
  ]) {
    const view = show(props);
    expect(screen.queryByText(/caught up/)).not.toBeInTheDocument();
    view.unmount();
  }
});

it('names failed sources, keeps the other items and retries', async () => {
  const onRetry = jest.fn();
  show({
    sections: { ...none, engineering: [row('ok')] },
    failed: ['Pipelines', 'Deploys'],
    onRetry,
  });
  expect(screen.getByRole('alert')).toHaveTextContent(
    'Could not load Pipelines, Deploys. The feed is incomplete.',
  );
  expect(screen.getByText('Item ok')).toBeInTheDocument();
  await userEvent.click(screen.getByRole('button', { name: 'Try again' }));
  expect(onRetry).toHaveBeenCalledTimes(1);
});
