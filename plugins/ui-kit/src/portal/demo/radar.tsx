import { useState, useRef } from 'react';
import { Page, SearchBox } from './shared';

const rings = ['Adopt', 'Trial', 'Assess', 'Hold'];
const areas = ['Languages', 'Platforms', 'Tools', 'Techniques'];
const technologies: [string, number, number, string][] = [
  ['TypeScript', 0, 0, 'Shared types for the portal, plugin APIs and tools.'],
  ['Go', 0, 1, 'Evaluate for latency-sensitive gateways.'],
  ['Kotlin', 0, 2, 'Assess JVM interoperability for new services.'],
  [
    'Backstage',
    1,
    0,
    'Compose the portal with frontend modules and plugin APIs.',
  ],
  ['Kubernetes', 1, 1, 'Run local service examples in an isolated cluster.'],
  [
    'Serverless',
    1,
    2,
    'Evaluate event-driven workloads with irregular demand.',
  ],
  ['Playwright', 2, 0, 'Cover full browser journeys before shipping a plugin.'],
  ['AG-UI', 2, 1, 'Try structured events for personal catalog reports.'],
  [
    'Material UI v4',
    2,
    3,
    'Avoid introducing new dependencies on legacy rendering APIs.',
  ],
  ['Contract tests', 3, 0, 'Verify shared contracts at package boundaries.'],
  ['Feature flags', 3, 1, 'Roll out experiments to selected users.'],
  ['Manual releases', 3, 3, 'Prefer repeatable release workflows.'],
];

export function Radar() {
  const [query, setQuery] = useState('');
  const container = useRef<HTMLDivElement>(null);
  const [quadrant, setQuadrant] = useState('');
  const [ring, setRing] = useState('');
  const [selected, select] = useState('TypeScript');
  const visible = technologies.filter(
    ([name, area, r]) =>
      (!quadrant || areas[area] === quadrant) &&
      (!ring || ring === rings[r]) &&
      name.toLowerCase().includes(query.toLowerCase()),
  );
  const active = visible.find(item => item[0] === selected) ?? visible[0];
  return (
    <Page
      title="Tech Radar"
      subtitle="Sample technology choices for the demo organization. Select a point to see the recommendation."
    >
      <div ref={container} className="demo-radar-container">
        <div className="demo-controls">
          <select
            aria-label="Filter by quadrant"
            value={quadrant}
            onChange={e => setQuadrant(e.target.value)}
          >
            <option value="">All quadrants</option>
            {areas.map(area => (
              <option key={area}>{area}</option>
            ))}
          </select>
          <SearchBox
            label="Search technologies"
            value={query}
            onChange={setQuery}
          />
          <select
            aria-label="Filter by ring"
            value={ring}
            onChange={e => setRing(e.target.value)}
          >
            <option value="">All rings</option>
            {rings.map(name => (
              <option key={name}>{name}</option>
            ))}
          </select>
          {document.fullscreenEnabled && (
            <button
              type="button"
              className="hub-button"
              onClick={() =>
                document.fullscreenElement
                  ? document.exitFullscreen()
                  : container.current?.requestFullscreen()
              }
            >
              Toggle fullscreen
            </button>
          )}
        </div>
        <div className="demo-radar">
          <div
            className="demo-plot"
            aria-label="Technology quadrants"
            role="group"
          >
            {areas.map(area => (
              <strong key={area}>{area}</strong>
            ))}
            <svg viewBox="0 0 100 100" aria-hidden="true">
              {[49, 37, 25, 13].map(r => (
                <circle key={r} cx="50" cy="50" r={r} />
              ))}
              <path d="M1 50H99M50 1V99" />
            </svg>
            {visible.map(([name, area, r], i) => {
              const angle =
                (([0, 1, 3, 2][area] + 2.5 + (r % 2 ? 0.12 : -0.08)) *
                  Math.PI) /
                2;
              const radius = 8 + 12 * r;
              return (
                <button
                  key={name}
                  type="button"
                  title={name}
                  aria-label={name}
                  aria-pressed={active?.[0] === name}
                  onClick={() => select(name)}
                  style={{
                    left: `${50 + Math.cos(angle) * radius}%`,
                    top: `${50 + Math.sin(angle) * radius}%`,
                  }}
                >
                  {i + 1}
                </button>
              );
            })}
          </div>
          <div className="demo-panel">
            {active ? (
              <article className="demo-detail" aria-live="polite">
                <small>
                  {areas[active[1]]} · {rings[active[2]]}
                </small>
                <h2>{active[0]}</h2>
                {active[3]}
              </article>
            ) : (
              <p>No matching technologies.</p>
            )}
            {visible.map(([name, , r], i) => (
              <button
                className="demo-choice"
                key={name}
                type="button"
                onClick={() => select(name)}
                aria-pressed={active?.[0] === name}
              >
                <strong>
                  {i + 1}. {name}
                </strong>
                <span>{rings[r]}</span>
              </button>
            ))}
          </div>
        </div>
      </div>
    </Page>
  );
}
