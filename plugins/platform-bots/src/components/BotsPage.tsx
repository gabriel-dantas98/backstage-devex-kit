import { useMemo } from 'react';
import {
  discoveryApiRef,
  fetchApiRef,
  useApi,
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
  return <BotsWorkspace client={client} />;
};
