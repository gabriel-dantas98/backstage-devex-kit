import { readBotDraft } from '@devex-kit/backstage-plugin-platform-bots-common';

import { useEffect, useMemo, useState } from 'react';
import {
  storageApiRef,
  identityApiRef,
  discoveryApiRef,
  fetchApiRef,
  useApi,
  useAppLocation,
  useAppNavigate,
} from '@backstage/frontend-plugin-api';

import { PlatformBotsClient } from '../api/PlatformBotsClient';
import { BotsWorkspace } from './BotsWorkspace';

export const BotsPage = () => {
  const discoveryApi = useApi(discoveryApiRef);
  const fetchApi = useApi(fetchApiRef);
  const client = useMemo(
    () => new PlatformBotsClient({ discoveryApi, fetchApi }),
    [discoveryApi, fetchApi],
  );
  const location = useAppLocation();
  const navigate = useAppNavigate();
  const [draft] = useState(() => readBotDraft(location.state));
  // Consume this history entry once so reload never restores a sent draft.
  useEffect(() => {
    if (draft && readBotDraft(location.state)) {
      navigate(location.pathname + location.search + location.hash, {
        replace: true,
        state: null,
      });
    }
  }, [draft, location, navigate]);

  const api = useApi(storageApiRef);
  const identity = useApi(identityApiRef);
  const prefs = useMemo(() => api.forBucket('platform-bots'), [api]);
  const [key, setKey] = useState<string>();
  const [showMetrics, setShowMetrics] = useState(true);
  const [warning, setWarning] = useState(false);
  useEffect(() => {
    let active = true;
    identity
      .getBackstageIdentity()
      .then(({ userEntityRef }) => {
        if (active) setKey(`metrics:${userEntityRef}`);
      })
      .catch(() => {
        if (active) setWarning(true);
      });
    return () => {
      active = false;
    };
  }, [identity]);
  useEffect(() => {
    if (!key) return undefined;
    const apply = (state: ReturnType<typeof prefs.snapshot>) => {
      if (typeof state.value === 'boolean') setShowMetrics(state.value);
    };
    apply(prefs.snapshot(key));
    const subscription = prefs.observe$(key).subscribe(apply);
    return () => subscription.unsubscribe();
  }, [key, prefs]);
  const change = (next: boolean) => {
    setShowMetrics(next);
    setWarning(!key);
    if (key) prefs.set(key, next).catch(() => setWarning(true));
  };
  return (
    <>
      {warning && (
        <p role="status">Preferência disponível apenas nesta sessão.</p>
      )}
      <BotsWorkspace
        client={client}
        initialDraft={draft}
        showMetrics={showMetrics}
        onMetricsChange={change}
      />
    </>
  );
};
