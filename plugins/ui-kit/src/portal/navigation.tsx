import { useEffect, useRef, useState } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import { createFrontendModule } from '@backstage/frontend-plugin-api';
import {
  NavContentBlueprint,
  type NavContentComponentProps,
  type NavContentNavItem,
} from '@backstage/plugin-app-react';
import {
  PlatformIcon,
  type PlatformIconName,
} from '@devex-kit/backstage-plugin-ui-kit-react';
import './navigation.css';

interface Destination {
  item: NavContentNavItem;
  icon?: PlatformIconName;
}

function organize(navItems: NavContentComponentProps['navItems']) {
  // Keep translated labels and resolved hrefs, even if the host remounts a page.
  const available = navItems.clone();
  function route(id: string, path: string, icon: PlatformIconName) {
    const items = available.rest();
    const target =
      items.find(link => link.node.spec.id === id) ??
      items.find(link => link.href === path);
    if (!target) return undefined;
    available.take(target.node.spec.id);
    return { item: target, icon };
  }
  const workspace = [
    route('page:home', '/', 'grid'),
    route('page:catalog', '/catalog', 'layers'),
    route('page:scaffolder', '/create', 'plus'),
  ];
  const delivery = [
    route('page:ui-kit/service', '/ui-kit/service', 'activity'),
    route('page:ui-kit/pipelines', '/ui-kit/pipelines', 'pipeline'),
    route('page:platform-bots', '/platform-bots', 'bot'),
  ];
  const showcase = route('page:ui-kit/showcase', '/ui-kit/showcase', 'box');
  const theme = route('page:theme-customizer', '/theme-customizer', 'palette');
  const extra = available
    .rest()
    .slice()
    .sort((a, b) => a.title.localeCompare(b.title))
    .map(item => ({ item }));
  return [
    { name: 'Workspace', destinations: workspace },
    { name: 'Operations', destinations: delivery },
    { name: 'Tools', destinations: [showcase, ...extra] },
    { name: 'Preferences', destinations: [theme] },
  ]
    .map(({ name, destinations }) => ({
      name,
      destinations: destinations.filter((target): target is Destination =>
        Boolean(target),
      ),
    }))
    .filter(section => section.destinations.length > 0);
}

function Brand() {
  return (
    <div className="dx-nav-brand">
      <svg
        aria-hidden="true"
        width="30"
        height="30"
        viewBox="0 0 32 32"
        fill="none"
      >
        <path d="m16 1 14 8-14 8-14-8Z" fill="#b6a7ff" />
        <path d="m2 12 12.5 7.2V31L2 23.8Z" fill="#947dfe" />
        <path d="M17.5 19.2 30 12v11.8L17.5 31Z" fill="#7451e1" />
        <path d="m8.8 9 7.2-4.1L23.2 9 16 13.1Z" fill="#35276a" />
      </svg>
      <span>DevEx Kit</span>
    </div>
  );
}

function Navigation({ navItems }: NavContentComponentProps) {
  const sections = organize(navItems);
  const [compact, setCompact] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
  const { pathname } = useLocation();
  const close = () => dialog.current?.close();
  useEffect(() => {
    close();
  }, [pathname]);
  useEffect(() => {
    const query = window.matchMedia('(min-width: 768px)');
    query.addEventListener('change', close);
    return () => query.removeEventListener('change', close);
  }, []);
  const links = (
    <nav className="dx-nav-links" aria-label="Main navigation">
      {sections.map(({ name, destinations }) => (
        <div className="dx-nav-section" key={name}>
          <div className="dx-nav-heading">{name}</div>
          {destinations.map(({ item, icon }) => (
            <NavLink
              key={item.node.spec.id}
              to={item.href}
              end={item.href === '/'}
              onClick={close}
              title={item.title}
            >
              <span className="dx-nav-icon" aria-hidden="true">
                {icon ? <PlatformIcon name={icon} size={18} /> : item.icon}
              </span>
              <span className="dx-nav-text">{item.title}</span>
            </NavLink>
          ))}
        </div>
      ))}
    </nav>
  );
  const action = compact ? 'Expand sidebar' : 'Collapse sidebar';
  return (
    <div className="dx-nav" data-testid="sidebar-root" data-compact={compact}>
      <div className="dx-nav-desktop">
        <Brand />
        {links}
        <button
          type="button"
          className="dx-nav-collapse"
          onClick={() => setCompact(value => !value)}
          aria-label={action}
          title={action}
        >
          <svg
            aria-hidden="true"
            width="18"
            height="18"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.7"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <rect x="3" y="4" width="18" height="16" rx="3" />
            <path d="M9 4v16" />
            <path d={compact ? 'm14 9 3 3-3 3' : 'm17 9-3 3 3 3'} />
          </svg>
          <span>{action}</span>
        </button>
      </div>
      <div className="dx-nav-mobile">
        <Brand />
        <button
          type="button"
          onClick={() => dialog.current?.showModal()}
          aria-haspopup="dialog"
        >
          <svg
            aria-hidden="true"
            width="18"
            height="18"
            viewBox="0 0 18 18"
            stroke="currentColor"
            strokeWidth="1.6"
            strokeLinecap="round"
          >
            <path d="M2 4h14M2 9h14M2 14h14" />
          </svg>{' '}
          Menu
        </button>
        <dialog aria-label="Portal menu" ref={dialog}>
          <div className="dx-nav-title">
            <Brand />
            <button type="button" onClick={close} aria-label="Close menu">
              <PlatformIcon name="close" />
            </button>
          </div>
          {links}
        </dialog>
      </div>
    </div>
  );
}

export const devexNavigation = createFrontendModule({
  pluginId: 'app',
  extensions: [NavContentBlueprint.make({ params: { component: Navigation } })],
});
