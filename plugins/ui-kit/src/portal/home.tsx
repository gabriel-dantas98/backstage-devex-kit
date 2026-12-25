import { useEffect } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useAppNavigate } from '@backstage/frontend-plugin-api';
import {
  ensureFont,
  FeedList,
  feedSections,
  PlatformIcon,
} from '@devex-kit/backstage-plugin-ui-kit-react';
import { useFeed } from '../feed/useFeed';
import { useServices } from '../feed/useServices';
import '../blocks/showcase/workspace.css';
import './home.css';
import { Reports } from './reports';
import { YourServices } from './services';

const tools = [
  [
    'activity',
    'Developer hub',
    'Deployments, logs and traces',
    '/ui-kit/service',
  ],
  ['bot', 'Platform Bots', 'Investigate with an assistant', '/platform-bots'],
  [
    'grid',
    'UI Showcase',
    'Preview components and copy JSX',
    '/ui-kit/showcase',
  ],
] as const;

export function PortalHome() {
  const navigate = useAppNavigate();
  const [params] = useSearchParams();
  const services = useServices();
  const feed = useFeed(services.ownedRefs, services.starredRefs);
  const sections = feedSections(feed.entries, {
    ownedEntityRefs: services.ownedRefs ?? [],
    starredEntityRefs: services.starredRefs,
  });
  useEffect(() => ensureFont('inter'), []);
  return (
    <div className="hub-shell dx-portal-page">
      <div className="hub-body portal-home">
        <div className="hub-heading">
          <h1>Developer home</h1>
          <Link className="hub-button primary" to="/create">
            <PlatformIcon name="plus" size={17} />
            Create component
          </Link>
        </div>
        <form
          className="hub-search"
          role="search"
          onSubmit={event => {
            event.preventDefault();
            const term = String(
              new FormData(event.currentTarget).get('q') ?? '',
            ).trim();
            navigate(
              term ? `/catalog?q=${encodeURIComponent(term)}` : '/catalog',
            );
          }}
        >
          <PlatformIcon name="search" size={19} />
          <input
            name="q"
            type="search"
            aria-label="Search catalog"
            placeholder="Search services, teams, APIs"
          />
          <button className="hub-button" type="submit">
            Search
          </button>
        </form>
        {params.get('reports') === '1' && <Reports />}
        <div className="home-grid">
          <div className="home-main">
            <YourServices
              services={services}
              urgent={sections.needsYou.flatMap(row => row.entityRef ?? [])}
            />
            <FeedList
              sections={sections}
              loading={feed.loading.map(({ title }) => title)}
              failed={feed.failed.map(({ title }) => title)}
              incomplete={services.owned.state === 'error'}
              onRetry={feed.retry}
            />
          </div>
          <nav className="home-panel" aria-label="Developer tools">
            <div className="home-title">
              <h2>Developer tools</h2>
              <Link
                className="home-settings"
                to="/theme-customizer"
                aria-label="Customize theme"
                title="Customize theme"
              >
                <PlatformIcon name="palette" />
              </Link>
            </div>
            {tools.map(([icon, label, hint, to]) => (
              <Link key={to} className="home-tool" to={to}>
                <span className="home-symbol">
                  <PlatformIcon name={icon} />
                </span>
                <span className="home-summary">
                  <strong>{label}</strong>
                  <span>{hint}</span>
                </span>
                <PlatformIcon name="chevron-right" size={16} />
              </Link>
            ))}
          </nav>
        </div>
      </div>
    </div>
  );
}
