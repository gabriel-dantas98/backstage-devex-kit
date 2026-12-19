import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import {
  ServiceGrid,
  ServiceCard,
  IconGallery,
  Tooltip,
  CopyToken,
  PlatformIcon,
  demoServices,
  iconNames,
} from './platform';

it('gives icons a name only when explicitly labelled', () => {
  const { container } = render(
    <>
      <PlatformIcon name="folder" />
      <PlatformIcon name="folder" label="Source files" />
    </>,
  );
  expect(screen.getAllByRole('img')).toHaveLength(1);
  expect(screen.getByLabelText('Source files')).toBeVisible();
  expect(container.querySelector('svg')).toHaveAttribute('aria-hidden', 'true');
  expect(iconNames).toHaveLength(50);
  expect(iconNames).toEqual(expect.arrayContaining(['bell', 'columns']));
});
it('filters icons by multiple words and copies the selected size as JSX', async () => {
  const user = userEvent.setup();
  render(<IconGallery />);
  const write = jest.spyOn(navigator.clipboard, 'writeText');
  await user.type(screen.getByRole('searchbox'), 'Pull request');
  expect(
    screen.queryByRole('button', { name: 'Copy diff icon' }),
  ).not.toBeInTheDocument();
  await user.click(screen.getByRole('button', { name: '24' }));
  await user.click(
    screen.getByRole('button', { name: 'Copy pull-request icon' }),
  );
  expect(write).toHaveBeenCalledWith(
    '<PlatformIcon name="pull-request" size={24} />',
  );
  expect(screen.getByRole('status')).toHaveTextContent('Copied');
  write.mockRestore();
});
it('offers a manual fallback if the browser denies clipboard access', async () => {
  const user = userEvent.setup();
  render(<CopyToken value="9f8e7d6" />);
  const write = jest
    .spyOn(navigator.clipboard, 'writeText')
    .mockRejectedValueOnce(new Error('Denied'));
  try {
    await user.click(screen.getByRole('button', { name: 'Copy 9f8e7d6' }));
    expect(await screen.findByText('Select and copy manually')).toBeVisible();
  } finally {
    write.mockRestore();
  }
});
it('escapes clipping, preserves prior descriptions, opens on keyboard or hover and dismisses on Escape', async () => {
  const user = userEvent.setup();
  const { container } = render(
    <Tooltip content="Open new tab">
      <button type="button" aria-describedby="desc">
        Open
      </button>
    </Tooltip>,
  );
  const button = screen.getByRole('button');
  await user.tab();
  const tooltip = screen.getByRole('tooltip');
  expect(container.contains(tooltip)).toBe(false);
  expect(button).toHaveAttribute('aria-describedby', `desc ${tooltip.id}`);
  await user.keyboard('{Escape}');
  expect(screen.queryByRole('tooltip')).toBeNull();
  expect(button).toHaveFocus();
  expect(button).toHaveAttribute('aria-describedby', 'desc');
  await user.tab();
  await user.hover(button);
  expect(screen.getByRole('tooltip')).toBeVisible();
  await user.unhover(button);
  expect(screen.queryByRole('tooltip')).toBeNull();
});
it('combines search with health counts and passes the full selected service', async () => {
  const user = userEvent.setup();
  const select = jest.fn();
  render(<ServiceGrid onSelect={select} />);
  await user.type(screen.getByRole('searchbox'), 'production');
  expect(screen.getByRole('option', { name: 'Offline (0)' })).toBeVisible();
  await user.selectOptions(screen.getByRole('combobox'), 'degraded');
  const card = within(screen.getByRole('article'));
  expect(card.getByText('payments-api')).toBeVisible();
  await user.click(card.getByRole('button', { name: 'Open' }));
  expect(select).toHaveBeenCalledWith(demoServices[0]);
  await user.selectOptions(screen.getByRole('combobox'), 'offline');
  await user.click(screen.getByRole('button', { name: 'Reset filters' }));
  expect(screen.getAllByRole('article')).toHaveLength(demoServices.length);
});
it('distinguishes a missing latency sample from a zero and expands details locally', async () => {
  const user = userEvent.setup();
  const service = { ...demoServices[0], p95: [] };
  const { rerender } = render(<ServiceCard service={service} />);
  expect(screen.getByText('—')).toBeVisible();
  await user.click(screen.getByRole('button', { name: 'Details' }));
  expect(screen.getByText(service.description)).toBeVisible();
  rerender(<ServiceCard service={{ ...service, p95: [0] }} />);
  expect(screen.getByText('0')).toBeVisible();
});
