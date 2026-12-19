import { useEffect, type ReactNode } from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  ensureFont,
  PlatformIcon,
  type PlatformIconName,
} from '@devex-kit/backstage-plugin-ui-kit-react';
import '../../blocks/showcase/workspace.css';
import './demo.css';

export function useSection(fallback: string) {
  return useLocation().pathname.split('/')[2] || fallback;
}

export function Sections({
  base,
  items,
}: {
  base: string;
  items: Record<string, string>;
}) {
  const section = useSection(Object.keys(items)[0]);
  return (
    <nav className="demo-tabs" aria-label="Sections">
      {Object.entries(items).map(([id, label]) => (
        <Link
          key={id}
          to={`${base}/${id}`}
          aria-current={id === section ? 'page' : undefined}
        >
          {label}
        </Link>
      ))}
    </nav>
  );
}

export function Page({
  title,
  children,
  action,
  subtitle,
}: {
  title: string;
  children: ReactNode;
  action?: ReactNode;
  subtitle?: string;
}) {
  useEffect(() => ensureFont('inter'), []);
  return (
    <div className="hub-shell dx-portal-page">
      <div className="hub-body dx-demo">
        <div className="hub-heading">
          <h1>{title}</h1>
          {action}
        </div>
        {subtitle && <p className="hub-sub">{subtitle}</p>}
        {children}
      </div>
    </div>
  );
}

export function Entry({
  to,
  title,
  description,
  icon,
  meta,
}: {
  to: string;
  title: string;
  description: string;
  icon: PlatformIconName;
  meta?: string;
}) {
  return (
    <Link to={to} className="demo-entry">
      <span className="demo-icon">
        <PlatformIcon name={icon} size={19} />
      </span>
      <span>
        <strong>{title}</strong>
        <small>{description}</small>
      </span>
      {meta && <span className="demo-meta">{meta}</span>}
      <PlatformIcon name="chevron-right" size={16} />
    </Link>
  );
}

export function SearchBox({
  value,
  onChange,
  label,
}: {
  value: string;
  onChange: (text: string) => void;
  label: string;
}) {
  return (
    <label className="hub-search">
      <PlatformIcon name="search" size={17} />
      <input
        type="search"
        aria-label={label}
        placeholder={label}
        value={value}
        onChange={e => onChange(e.target.value)}
      />
    </label>
  );
}
