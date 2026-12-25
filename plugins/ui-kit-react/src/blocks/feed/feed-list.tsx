import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Button } from '../primitives/button';
import type { FeedRow, FeedSections } from './sections';
import './feed-list.css';

const PAGE = 5;
const dates = new Intl.DateTimeFormat('en', {
  dateStyle: 'medium',
  timeStyle: 'short',
});

function Row({ row }: { row: FeedRow }) {
  const { action } = row;
  const name = action && `${action.label}: ${row.title}`;
  return (
    <li data-tone={row.tone}>
      <div>
        <strong>{row.title}</strong>
        <p>
          <span>{row.reason}</span>
          <span>{row.source}</span>
          {row.occurredAt && (
            <time dateTime={row.occurredAt}>
              {dates.format(new Date(row.occurredAt))}
            </time>
          )}
          {row.demo && <span className="dx-feed-demo">Demo data</span>}
        </p>
      </div>
      {action &&
        (action.external ? (
          <a href={action.href} aria-label={name}>
            {action.label}
          </a>
        ) : (
          <Link to={action.href} aria-label={name}>
            {action.label}
          </Link>
        ))}
    </li>
  );
}

function Section({
  title,
  rows,
  empty,
}: {
  title: string;
  rows: FeedRow[];
  empty?: string;
}) {
  const [limit, setLimit] = useState(PAGE);
  if (!rows.length && !empty) return null;
  return (
    <section className="dx-feed-section" aria-label={title}>
      <h2>{title}</h2>
      {rows.length ? (
        <ul>
          {rows.slice(0, limit).map(row => (
            <Row key={row.key} row={row} />
          ))}
        </ul>
      ) : (
        <p className="dx-feed-note" role="status">
          {empty}
        </p>
      )}
      {rows.length > limit && (
        <Button
          aria-label={`Show more in ${title}`}
          onClick={() => setLimit(value => value + PAGE)}
        >
          Show more
        </Button>
      )}
    </section>
  );
}

export interface FeedListProps {
  sections: FeedSections;
  /** Titles of the sources still loading. */
  loading?: readonly string[];
  /** Titles of the sources that failed. */
  failed?: readonly string[];
  /** Something else is missing, such as the viewer's services. */
  incomplete?: boolean;
  /** Reloads the failed sources only. */
  onRetry?: () => void;
}

/** Presents feed sections. The host loads the sources. */
export function FeedList({
  sections,
  loading = [],
  failed = [],
  incomplete = false,
  onRetry,
}: FeedListProps) {
  const complete = !loading.length && !failed.length && !incomplete;
  return (
    <div className="dx-feed">
      {failed.length > 0 && (
        <div className="dx-feed-note" role="alert">
          Could not load {failed.join(', ')}. The feed is incomplete.{' '}
          {onRetry && <Button onClick={onRetry}>Try again</Button>}
        </div>
      )}
      {!failed.length && incomplete && (
        <p className="dx-feed-note" role="status">
          The feed is incomplete.
        </p>
      )}
      <Section
        title="Needs you"
        rows={sections.needsYou}
        empty={complete ? "You're all caught up" : undefined}
      />
      <Section title="Changed in your services" rows={sections.yourServices} />
      <Section title="Across engineering" rows={sections.engineering} />
      {loading.length > 0 && (
        <p className="dx-feed-note" role="status">
          Loading {loading.join(', ')}…
        </p>
      )}
    </div>
  );
}
