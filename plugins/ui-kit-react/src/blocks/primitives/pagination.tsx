import { Button } from './button';
import './sortable-table.css';

export interface PaginationProps {
  /** Zero-based. */
  page: number;
  pageSize: number;
  total: number;
  onPageChange: (page: number) => void;
  /** Omit both to hide the page size control. */
  pageSizeOptions?: number[];
  onPageSizeChange?: (size: number) => void;
}

export const Pagination = ({
  page,
  pageSize,
  total,
  onPageChange,
  pageSizeOptions,
  onPageSizeChange,
}: PaginationProps) => (
  <div className="dx-pagination" role="group" aria-label="Pagination">
    {pageSizeOptions && onPageSizeChange && (
      <label>
        Rows per page
        <select
          value={pageSize}
          onChange={event => onPageSizeChange(Number(event.target.value))}
        >
          {pageSizeOptions.map(size => (
            <option key={size}>{size}</option>
          ))}
        </select>
      </label>
    )}
    <span role="status">
      {total === 0 ? 0 : page * pageSize + 1} -{' '}
      {Math.min((page + 1) * pageSize, total)} of {total}
    </span>
    <Button disabled={page === 0} onClick={() => onPageChange(page - 1)}>
      Previous
    </Button>
    <Button
      disabled={(page + 1) * pageSize >= total}
      onClick={() => onPageChange(page + 1)}
    >
      Next
    </Button>
  </div>
);
