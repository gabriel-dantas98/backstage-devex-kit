import { readBotDraft } from '@devex-kit/backstage-plugin-platform-bots-common';

import { useEffect, useMemo, useState } from 'react';
import {
  discoveryApiRef,
  fetchApiRef,
  useApi,
  useAppLocation,
  useAppNavigate,
} from '@backstage/frontend-plugin-api';
import {
  PLATFORM_BOTS_PLUGIN_ID,
  type KagentClusterStatus,
} from '@devex-kit/backstage-plugin-platform-bots-common';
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

  const [kagent, setKagent] = useState<KagentClusterStatus>();

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const base = await discoveryApi.getBaseUrl(PLATFORM_BOTS_PLUGIN_ID);
      const res = await fetchApi.fetch(`${base}/kagent`);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const body = (await res.json()) as KagentClusterStatus;
      if (!cancelled) setKagent(body);
    })().catch(() => {
      if (!cancelled) {
        setKagent({
          configured: false,
          reachable: false,
          clusterName: 'dev',
          pods: [],
          agents: [],
          harnesses: [],
          error: 'sem resposta do backend',
        });
      }
    });
    return () => {
      cancelled = true;
    };
  }, [discoveryApi, fetchApi]);

  return <BotsWorkspace client={client} initialDraft={draft} kagent={kagent} />;
};
