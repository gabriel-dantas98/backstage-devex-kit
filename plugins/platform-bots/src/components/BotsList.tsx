import { Badge, Cell, CellText, Table, Text } from '@backstage/ui';
import type { ColumnConfig } from '@backstage/ui';
import type { PlatformBot } from '@devex-kit/backstage-plugin-platform-bots-common';

const columns: readonly ColumnConfig<PlatformBot>[] = [
  {
    id: 'name',
    label: 'Bot',
    isRowHeader: true,
    cell: bot => <CellText title={bot.name} description={bot.description} />,
  },
  {
    id: 'status',
    label: 'Status',
    cell: bot => (
      <Cell>
        <Badge size="small">{bot.status}</Badge>
      </Cell>
    ),
  },
  {
    id: 'lastRunAt',
    label: 'Last run',
    cell: bot => <CellText title={bot.lastRunAt ?? 'never'} />,
  },
];

export const BotsList = ({ bots }: { bots: PlatformBot[] | undefined }) => (
  <Table
    columnConfig={columns}
    data={bots}
    pagination={{ type: 'none' }}
    emptyState={<Text color="secondary">No bots yet</Text>}
  />
);
