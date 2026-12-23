import type { ReactNode } from 'react';
import '../tokens/tokens.css';
import './sortable-table.css';

export interface TableSort {
  column: string;
  direction: 'ascending' | 'descending';
}

export interface TableColumn<T> {
  id: string;
  label: string;
  cell: (row: T) => ReactNode;
  sortable?: boolean;
  /** The cell that names the row for screen readers. */
  rowHeader?: boolean;
  width?: string;
}

export interface SortableTableProps<T> {
  label: string;
  columns: TableColumn<T>[];
  /** Rows for the current page, already sorted. */
  rows: readonly T[];
  rowKey: (row: T) => string;
  sort: TableSort | null;
  onSortChange: (sort: TableSort) => void;
  empty: ReactNode;
}

const arrows = { ascending: '↑', descending: '↓' } as const;

export function SortableTable<T>({
  label,
  columns,
  rows,
  rowKey,
  sort,
  onSortChange,
  empty,
}: SortableTableProps<T>) {
  const directionOf = (id: string) =>
    sort?.column === id ? sort.direction : undefined;
  return (
    <table className="dx-table" aria-label={label}>
      <thead>
        <tr>
          {columns.map(({ id, label: text, sortable, width }) => {
            const direction = directionOf(id);
            return (
              <th
                key={id}
                scope="col"
                style={{ width }}
                aria-sort={sortable ? direction ?? 'none' : undefined}
              >
                {sortable ? (
                  <button
                    type="button"
                    onClick={() =>
                      onSortChange({
                        column: id,
                        direction:
                          direction === 'ascending'
                            ? 'descending'
                            : 'ascending',
                      })
                    }
                  >
                    {text}{' '}
                    <span aria-hidden="true">
                      {direction ? arrows[direction] : '↕'}
                    </span>
                  </button>
                ) : (
                  text
                )}
              </th>
            );
          })}
        </tr>
      </thead>
      <tbody>
        {rows.length === 0 && (
          <tr>
            <td className="dx-table-empty" colSpan={columns.length}>
              {empty}
            </td>
          </tr>
        )}
        {rows.map(row => (
          <tr key={rowKey(row)}>
            {columns.map(({ id, cell, rowHeader }) =>
              rowHeader ? (
                <th key={id} scope="row">
                  {cell(row)}
                </th>
              ) : (
                <td key={id}>{cell(row)}</td>
              ),
            )}
          </tr>
        ))}
      </tbody>
    </table>
  );
}
