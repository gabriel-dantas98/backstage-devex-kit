import { useState } from 'react';
import { Link } from 'react-router-dom';
import { coreApis, useApi } from '@backstage/frontend-plugin-api';
import { UserNotificationSettingsCard } from '@backstage/plugin-notifications';

export function NotificationPreferences() {
  const discovery = useApi(coreApis.discovery);
  const client = useApi(coreApis.fetch);
  const [status, setStatus] = useState<'idle' | 'pending' | 'sent' | 'error'>(
    'idle',
  );
  async function send() {
    setStatus('pending');
    try {
      const base = await discovery.getBaseUrl('devex-demo');
      const result = await client.fetch(`${base}/test-notification`, {
        method: 'POST',
      });
      setStatus(result.ok ? 'sent' : 'error');
    } catch {
      setStatus('error');
    }
  }
  return (
    <>
      <div className="demo-choice">
        <button
          type="button"
          className="hub-button"
          disabled={status === 'pending'}
          onClick={send}
        >
          Send test notification
        </button>
        <Link className="hub-link" to="/notifications">
          Open inbox
        </Link>
      </div>
      {status === 'sent' && (
        <p role="status">Test notification sent to your account.</p>
      )}
      {status === 'error' && (
        <p role="alert">Could not send test notification. Try again.</p>
      )}
      <UserNotificationSettingsCard />
    </>
  );
}
