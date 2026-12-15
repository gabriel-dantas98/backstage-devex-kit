import { render, screen } from '@testing-library/react';
import { DataTable } from './data-table';

describe('DataTable', () => {
  it('renders columns and rows', () => {
    render(
      <DataTable
        caption="Services"
        columns={['Service', 'Status']}
        rows={[['payments-api', 'ready']]}
      />,
    );
    expect(screen.getByText('Services')).toBeVisible();
    expect(screen.getByRole('columnheader', { name: 'Service' })).toBeVisible();
    expect(screen.getByText('payments-api')).toBeVisible();
    expect(screen.getByText('ready')).toBeVisible();
  });
});
