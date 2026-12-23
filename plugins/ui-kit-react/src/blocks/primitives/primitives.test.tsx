import { useState } from 'react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Button } from './button';
import { Pagination } from './pagination';
import { SearchInput } from './search-input';
import { SortableTable, type TableSort } from './sortable-table';

it('Button does not submit a surrounding form by default', async () => {
  const submit = jest.fn(event => event.preventDefault());
  const click = jest.fn();
  render(
    <form onSubmit={submit}>
      <Button variant="primary" onClick={click}>
        Investigate
      </Button>
    </form>,
  );
  await userEvent.click(screen.getByRole('button', { name: 'Investigate' }));
  expect(click).toHaveBeenCalledTimes(1);
  expect(submit).not.toHaveBeenCalled();
});

it('SearchInput exposes its label and reports the typed value', async () => {
  const change = jest.fn();
  render(<SearchInput label="Filter pipelines" value="" onChange={change} />);
  await userEvent.type(
    screen.getByRole('searchbox', { name: 'Filter pipelines' }),
    'a',
  );
  expect(change).toHaveBeenCalledWith('a');
});

const SortHarness = () => {
  const [sort, setSort] = useState<TableSort | null>(null);
  return (
    <SortableTable
      label="Checks"
      columns={[
        {
          id: 'name',
          label: 'Name',
          sortable: true,
          rowHeader: true,
          cell: row => row,
        },
        { id: 'note', label: 'Note', cell: () => 'ok' },
      ]}
      rows={['api']}
      rowKey={row => row}
      sort={sort}
      onSortChange={setSort}
      empty="Nothing here"
    />
  );
};

it('SortableTable toggles the direction with the keyboard', async () => {
  render(<SortHarness />);
  const header = screen.getByRole('columnheader', { name: /Name/ });
  expect(header).toHaveAttribute('aria-sort', 'none');
  await userEvent.tab();
  await userEvent.keyboard('{Enter}');
  expect(header).toHaveAttribute('aria-sort', 'ascending');
  await userEvent.keyboard('{Enter}');
  expect(header).toHaveAttribute('aria-sort', 'descending');
  expect(
    screen.getByRole('columnheader', { name: 'Note' }),
  ).not.toHaveAttribute('aria-sort');
  expect(screen.getByRole('rowheader', { name: 'api' })).toBeInTheDocument();
});

it('Pagination shows the range and stops at both ends', async () => {
  const change = jest.fn();
  const { rerender } = render(
    <Pagination page={0} pageSize={5} total={7} onPageChange={change} />,
  );
  expect(screen.getByText('1 - 5 of 7')).toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Previous' })).toBeDisabled();
  await userEvent.click(screen.getByRole('button', { name: 'Next' }));
  expect(change).toHaveBeenCalledWith(1);
  rerender(
    <Pagination page={1} pageSize={5} total={7} onPageChange={change} />,
  );
  expect(screen.getByText('6 - 7 of 7')).toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Next' })).toBeDisabled();
  rerender(
    <Pagination page={0} pageSize={5} total={0} onPageChange={change} />,
  );
  expect(screen.getByText('0 - 0 of 0')).toBeInTheDocument();
});
