import {
  CellText,
  Table,
  Text,
  type ColumnConfig,
  type TableItem,
} from '@backstage/ui';
import './data-table.css';

interface DataRow extends TableItem {
  id: string;
  cells: string[];
}

export interface DataTableProps {
  columns: string[];
  rows: string[][];
  caption?: string;
}

export const DataTable = ({ columns, rows, caption }: DataTableProps) => {
  const data: DataRow[] = rows.map((cells, index) => ({
    id: String(index),
    cells,
  }));
  const columnConfig: ColumnConfig<DataRow>[] = columns.map((label, index) => ({
    id: `c${index}`,
    label,
    isRowHeader: index === 0,
    cell: row => <CellText title={row.cells[index] ?? ''} />,
  }));
  return (
    <div
      className="dk-data-table"
      // eslint-disable-next-line jsx-a11y/no-noninteractive-tabindex
      tabIndex={0}
      role="region"
      aria-label={caption ?? 'Table'}
    >
      {caption ? (
        <Text as="p" variant="body-x-small" color="secondary">
          {caption}
        </Text>
      ) : null}
      <Table
        columnConfig={columnConfig}
        data={data}
        pagination={{ type: 'none' }}
      />
    </div>
  );
};
