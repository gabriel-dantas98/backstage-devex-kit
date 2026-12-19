import { useState, useEffect, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import {
  coreApis,
  FeatureFlagState,
  useApi,
} from '@backstage/frontend-plugin-api';
import { Page, Sections, useSection } from './shared';
import { guestGroup } from './destinations';

function Appearance() {
  const themes = useApi(coreApis.appTheme);
  const [active, setActive] = useState(themes.getActiveThemeId());
  return (
    <>
      <div className="demo-choice">
        <strong>Appearance</strong>
        <select
          aria-label="Appearance"
          value={active ?? ''}
          onChange={e => {
            const id = e.target.value || undefined;
            themes.setActiveThemeId(id);
            setActive(id);
          }}
        >
          <option value="">Auto</option>
          {themes.getInstalledThemes().map(theme => (
            <option value={theme.id} key={theme.id}>
              {theme.title}
            </option>
          ))}
        </select>
      </div>
      <div className="demo-choice">
        <span>
          <strong>Custom theme</strong>
          <small>Palette, typography, density and corners</small>
        </span>
        <Link className="hub-button" to="/theme-customizer">
          Edit theme
        </Link>
      </div>
    </>
  );
}

function Flags() {
  const flags = useApi(coreApis.featureFlags);
  const [enabled, setEnabled] = useState(flags.isActive('devex-reports'));
  return (
    <div className="demo-choice">
      <span>
        <label htmlFor="reports-toggle">
          <strong>Personal reports</strong>
        </label>
        <small>Show the report builder on Developer home.</small>
      </span>
      <input
        type="checkbox"
        id="reports-toggle"
        checked={enabled}
        onChange={e => {
          flags.save({
            states: {
              'devex-reports': e.target.checked
                ? FeatureFlagState.Active
                : FeatureFlagState.None,
            },
            merge: true,
          });
          setEnabled(e.target.checked);
        }}
      />
    </div>
  );
}

export function Settings({
  notificationSettings,
}: {
  notificationSettings: ReactNode;
}) {
  const tab = useSection('general');
  const identity = useApi(coreApis.identity);
  const [user, setUser] = useState('');

  useEffect(() => {
    identity.getBackstageIdentity().then(
      u => setUser(u.userEntityRef),
      () => setUser('Identity unavailable'),
    );
  }, [identity]);
  return (
    <Page title="Settings">
      <Sections
        base="/settings"
        items={{
          general: 'General',
          'auth-providers': 'Authentication Providers',
          'feature-flags': 'Feature Flags',
          notifications: 'Notifications',
        }}
      />
      <div className="demo-panel">
        {tab === 'general' && (
          <>
            <div className="demo-choice">
              <span>
                <strong>Profile</strong>
                <small>{user}</small>
              </span>
              <Link className="hub-button" to={guestGroup}>
                View team
              </Link>
            </div>
            <Appearance />
          </>
        )}
        {tab === 'auth-providers' && (
          <div className="demo-choice">
            <span>
              <strong>Guest</strong>
              <small>{user}</small>
            </span>
            <button
              type="button"
              className="hub-button"
              onClick={() => identity.signOut()}
            >
              Sign out
            </button>
          </div>
        )}
        {tab === 'feature-flags' && <Flags />}
        {tab === 'notifications' && notificationSettings}
      </div>
    </Page>
  );
}
