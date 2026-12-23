import type { StatusDefinition } from './status-engine';
import '../tokens/tokens.css';
import './status-filters.css';

export function StatusFilters<S extends string>({
  summary,
  value,
  onChange,
}: {
  summary: {
    total: number;
    facets: (StatusDefinition & { key: S; count: number })[];
  };
  value?: S | null;
  onChange: (key: S | null) => void;
}) {
  return (
    <div className="dx-filters" role="group" aria-label="Filter by status">
      <button
        type="button"
        aria-pressed={value === null || value === undefined}
        onClick={() => onChange(null)}
      >
        All <strong>{summary.total}</strong>
      </button>
      {summary.facets.map(({ key, label, tone, count }) => (
        <button
          type="button"
          key={key}
          aria-pressed={value === key}
          onClick={() => onChange(value === key ? null : key)}
        >
          <span className="dx-dot" data-tone={tone} />
          {label} <strong>{count}</strong>
        </button>
      ))}
    </div>
  );
}
