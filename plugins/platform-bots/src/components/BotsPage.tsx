import { readBotDraft } from '@devex-kit/backstage-plugin-platform-bots-common';
import { useMemo, useState, useEffect } from 'react';
import {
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
  return <BotsWorkspace client={client} initialDraft={draft} />;
};
