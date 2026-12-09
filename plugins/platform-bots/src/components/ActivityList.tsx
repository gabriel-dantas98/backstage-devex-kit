import { useState } from 'react';
import { Text } from '@backstage/ui';
import type {
  ActivityEvent,
  ActivityStatus,
} from '@devex-kit/backstage-plugin-platform-bots-common';

const statusText = (status: ActivityStatus): string => {
  switch (status) {
    case 'running':
      return 'em andamento';
    case 'done':
      return 'feito';
    case 'error':
      return 'falhou';
    default: {
      const exhaustive: never = status;
      return exhaustive;
    }
  }
};

const ActivityItem = ({ event }: { event: ActivityEvent }) => {
  const [open, setOpen] = useState(false);
  return (
    <li className="pb-activity-item" data-status={event.status}>
      <span className="pb-sr">{statusText(event.status)}</span>
      <span className="pb-activity-dot" aria-hidden="true" />
      <div className="pb-activity-copy">
        <Text as="span" variant="body-small" weight="bold">
          {event.label}
        </Text>
        <Text as="span" variant="body-small" color="secondary">
          {event.detail}
        </Text>
        {event.technical ? (
          <button
            type="button"
            className="pb-details"
            aria-expanded={open}
            onClick={() => setOpen(current => !current)}
          >
            Detalhes
          </button>
        ) : null}
        {open && event.technical ? (
          <pre className="pb-technical">{event.technical}</pre>
        ) : null}
      </div>
    </li>
  );
};

export const ActivityList = ({ events }: { events: ActivityEvent[] }) => {
  if (events.length === 0) return null;
  return (
    <ol className="pb-activity" data-testid="activity-stream">
      {events.map(event => (
        <ActivityItem key={event.id} event={event} />
      ))}
    </ol>
  );
};
