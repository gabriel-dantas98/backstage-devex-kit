import { useEffect, type ReactNode } from 'react';
import {
  ensureFont,
  PlatformIcon,
  type PlatformIconName,
} from '@devex-kit/backstage-plugin-ui-kit-react';
import './workspace.css';

export function Frame({
  children,
  title,
  action,
  onClick,
  icon,
}: {
  children: ReactNode;
  title: string;
  action: string;
  onClick?: () => void;
  icon: PlatformIconName;
}) {
  useEffect(() => ensureFont('inter'), []);
  return (
    <div className="hub-shell">
      <header className="hub-bar">
        <div className="hub-line">
          <PlatformIcon name="layers" size={17} />
          <span>DevEx Kit</span>
          <PlatformIcon name="chevron-right" size={14} />
          <strong>{title}</strong>
        </div>
        {onClick && (
          <button className="hub-button" type="button" onClick={onClick}>
            <PlatformIcon name={icon} size={15} />
            {action}
          </button>
        )}
      </header>
      <div className="hub-body">{children}</div>
    </div>
  );
}
