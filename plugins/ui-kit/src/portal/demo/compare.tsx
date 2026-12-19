import { useMyGroups } from '../useMyGroups';
import { useSearchParams } from 'react-router-dom';
import { PlatformIcon } from '@devex-kit/backstage-plugin-ui-kit-react';
import { comparisons } from './destinations';
import { Page } from './shared';
import './compare.css';

function openWindow(url: string, right: boolean) {
  const width = Math.floor(window.screen.availWidth / 2);
  window.open(
    url,
    '_blank',
    `popup,noopener,noreferrer,left=${
      right ? width : 0
    },top=0,width=${width},height=${window.screen.availHeight}`,
  );
}

function WindowPreview({ right }: { right: boolean }) {
  return (
    <svg className="demo-window" viewBox="0 0 340 126" aria-hidden="true">
      <rect
        x="26"
        y="16"
        width="288"
        height="136"
        rx="7"
        fill="var(--hub-paper)"
      />
      <path
        d="M26 23q0-7 7-7h45v110H26Z"
        fill={right ? 'var(--devex-sidebar-bg,#15192b)' : '#333'}
      />
      <circle cx="37" cy="28" r="4" fill="currentColor" />
      <rect
        x="44"
        y="26"
        width="22"
        height="4"
        rx="2"
        fill="white"
        opacity=".8"
      />
      {[0, 1, 2, 3, 4, 5].map(i => (
        <g key={i} transform={`translate(32 ${42 + i * 14})`}>
          {i === 1 && (
            <rect
              width="40"
              height="12"
              rx="2"
              fill="currentColor"
              opacity=".55"
            />
          )}
          <circle cx="5" cy="6" r="2" fill="white" opacity=".75" />
          <rect
            x="11"
            y="5"
            width={i % 2 ? 18 : 24}
            height="2"
            rx="1"
            fill="white"
            opacity=".65"
          />
        </g>
      ))}
      <rect
        x="90"
        y="30"
        width="60"
        height="6"
        rx="2"
        fill="var(--hub-ink)"
        opacity=".75"
      />
      <rect x="265" y="27" width="36" height="12" rx="3" fill="currentColor" />
      {[0, 1, 2].map(i => (
        <g key={i} transform={`translate(90 ${50 + i * 27})`}>
          <rect
            width="211"
            height="24"
            rx={right ? 5 : 1}
            fill="var(--hub-tint)"
            stroke="var(--hub-line)"
          />
          <rect
            x="7"
            y="6"
            width="12"
            height="12"
            rx={right ? 4 : 1}
            fill="currentColor"
            opacity=".6"
          />
          <rect
            x="26"
            y="7"
            width={i % 2 ? 55 : 44}
            height="4"
            rx="2"
            fill="var(--hub-ink)"
            opacity=".45"
          />
          <rect
            x="26"
            y="14"
            width="76"
            height="3"
            rx="1"
            fill="var(--hub-line)"
          />
          <rect
            x="167"
            y="9"
            width="30"
            height="6"
            rx="3"
            fill="currentColor"
            opacity=".35"
          />
        </g>
      ))}
    </svg>
  );
}

export function Compare() {
  const [params, setParams] = useSearchParams();
  const groups = useMyGroups();
  const [name, fallback, official] =
    comparisons.find(([label]) => label === params.get('view')) ??
    comparisons[2];
  const local =
    name === 'My Group' && groups.length === 1 ? groups[0].href : fallback;
  return (
    <Page
      title="Compare demos"
      subtitle="Pick a destination, then open each portal in its own window."
    >
      <div className="demo-pair">
        {[false, true].map(right => {
          const label = right ? 'DevEx Kit' : 'Backstage';
          const path = right ? local : official ?? local;
          const url = right ? path : `https://demo.backstage.io${path}`;
          return (
            <div className="demo-panel" key={label}>
              <WindowPreview right={right} />
              <div className="demo-launch">
                <div>
                  <small>{right ? 'Right window' : 'Left window'}</small>
                  <h2>{label}</h2>
                </div>
                <button
                  type="button"
                  className={right ? 'hub-button primary' : 'hub-button'}
                  aria-label={`Open ${label} · ${name}`}
                  onClick={() => openWindow(url, right)}
                >
                  Open <PlatformIcon name="arrow-up-right" size={15} />
                </button>
                <code>{path}</code>
              </div>
            </div>
          );
        })}
      </div>
      <h2>Destination</h2>
      <div className="demo-options" role="group" aria-label="Destination">
        {comparisons.map(([label, , , icon]) => (
          <button
            type="button"
            key={label}
            onClick={() => setParams({ view: label }, { replace: true })}
            aria-pressed={label === name}
          >
            <PlatformIcon name={icon} size={17} />
            {label}
            {label === name && <PlatformIcon name="check" size={16} />}
          </button>
        ))}
      </div>
      <p className="hub-sub">
        Each portal uses its own demo data. If your browser opens tabs, move
        them into separate windows and tile them side by side.
      </p>
    </Page>
  );
}
