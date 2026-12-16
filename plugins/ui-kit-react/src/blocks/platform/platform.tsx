import { useEffect, useState } from 'react';
import { iconNames, PlatformIcon } from './icons';
import { BadgeToken, StatusPill } from './services';
import { Tooltip } from './tooltip';
import './platform.css';

export { PlatformIcon, iconNames, type PlatformIconName } from './icons';
export {
  BadgeToken,
  StatusPill,
  ServiceCard,
  ServiceGrid,
  demoServices,
  type Service,
  type ServiceStatus,
} from './services';
export { Tooltip } from './tooltip';

function useCopy() {
  const [feedback, setFeedback] = useState<{
    value: string;
    copied: boolean;
  }>();
  useEffect(() => {
    if (!feedback?.copied) return undefined;
    const timeout = setTimeout(() => setFeedback(undefined), 2800);
    return () => clearTimeout(timeout);
  }, [feedback]);
  async function copy(value: string) {
    try {
      await navigator.clipboard.writeText(value);
      setFeedback({ value, copied: true });
    } catch {
      setFeedback({ value, copied: false });
    }
  }
  const message = feedback && (
    <span className="dxp-message" role="status">
      {feedback.copied ? 'Copied' : 'Select and copy manually'}
      <code>{feedback.value}</code>
    </span>
  );
  return { copy, message, feedback, reset: () => setFeedback(undefined) };
}

export function CopyToken({ value }: { value: string }) {
  const { copy, feedback, message } = useCopy();
  const copied = feedback?.copied && feedback.value === value;
  return (
    <span className="dxp-copy">
      <Tooltip content={copied ? 'Copied' : 'Copy to clipboard'}>
        <button
          type="button"
          aria-label={`Copy ${value}`}
          onClick={() => void copy(value)}
        >
          <code>{value}</code>
          <PlatformIcon name={copied ? 'check' : 'copy'} size={14} />
        </button>
      </Tooltip>
      {feedback && !copied && feedback.value === value && message}
      <span role="status" className="dxp-sr">
        {copied ? 'Copied' : ''}
      </span>
    </span>
  );
}

export function IconGallery() {
  const [query, setQuery] = useState('');
  const [size, setSize] = useState(20);
  const { copy, message, feedback, reset } = useCopy();
  const icons = iconNames.filter(name =>
    name.includes(query.trim().toLowerCase().replace(/\s+/g, '-')),
  );
  return (
    <div className="dxp-root">
      <div className="dxp-tools">
        <label className="dxp-search">
          <PlatformIcon name="search" size={16} />
          <input
            type="search"
            aria-label="Search icons"
            value={query}
            placeholder={`Search ${iconNames.length} icons`}
            onChange={e => {
              setQuery(e.target.value);
              reset();
            }}
          />
        </label>
        <div className="dxp-segments" role="group" aria-label="Icon size">
          {[16, 20, 24, 32].map(n => (
            <button
              key={n}
              type="button"
              aria-pressed={size === n}
              onClick={() => {
                setSize(n);
                reset();
              }}
            >
              {n}
            </button>
          ))}
        </div>
      </div>
      {message ?? (
        <div className="dxp-hint">Select an icon to copy its JSX.</div>
      )}
      <div className="dxp-icons">
        {icons.map(name => {
          const jsx = `<PlatformIcon name="${name}" size={${size}} />`;
          const copied = feedback?.copied && feedback.value === jsx;
          return (
            <Tooltip content={copied ? 'Copied' : 'Copy JSX'} key={name}>
              <button
                type="button"
                aria-label={`Copy ${name} icon`}
                data-copied={copied}
                onClick={() => void copy(jsx)}
              >
                <PlatformIcon name={name} size={size} />
                <span>{name}</span>
              </button>
            </Tooltip>
          );
        })}
      </div>
      {!icons.length && (
        <div className="dxp-empty" role="status">
          No matching icons
          <button type="button" onClick={() => setQuery('')}>
            Clear search
          </button>
        </div>
      )}
    </div>
  );
}

export function PlatformElements() {
  const [range, setRange] = useState('1h');
  const timeRanges = [
    ['15m', 'Last 15 minutes'],
    ['1h', 'Last hour'],
    ['24h', 'Last 24 hours'],
  ];
  return (
    <div className="dxp-elements">
      <section>
        <h3>Service health</h3>
        <div>
          <StatusPill status="healthy" />
          <StatusPill status="degraded" />
          <StatusPill status="deploying" />
          <StatusPill status="offline" />
        </div>
      </section>
      <section>
        <h3>Environment</h3>
        <div>
          <BadgeToken>
            <PlatformIcon name="globe" size={14} /> production
          </BadgeToken>
          <BadgeToken>
            <PlatformIcon name="layers" size={14} /> staging
          </BadgeToken>
          <BadgeToken>us-east-1</BadgeToken>
        </div>
      </section>
      <section>
        <h3>Copy tokens</h3>
        <div>
          <CopyToken value="payments-api" />
          <CopyToken value="v2.18.0" />
          <CopyToken value="9f8e7d6" />
        </div>
      </section>
      <section>
        <h3>Tooltips</h3>
        <div>
          <div className="dxp-segments" role="group" aria-label="Time range">
            {timeRanges.map(([key, hint]) => (
              <Tooltip key={key} content={hint}>
                <button
                  type="button"
                  aria-pressed={key === range}
                  onClick={() => setRange(key)}
                >
                  {key}
                </button>
              </Tooltip>
            ))}
          </div>
          <Tooltip content="Time ranges apply to the selected service.">
            <button
              className="dxp-help"
              aria-label="About time ranges"
              type="button"
            >
              <PlatformIcon name="info" size={17} />
            </button>
          </Tooltip>
        </div>
      </section>
    </div>
  );
}
