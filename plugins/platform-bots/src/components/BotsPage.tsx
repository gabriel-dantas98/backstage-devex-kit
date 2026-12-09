import { useEffect, useState } from 'react';
import {
  discoveryApiRef,
  fetchApiRef,
  useApi,
} from '@backstage/frontend-plugin-api';
import { Text } from '@backstage/ui';
import type {
  ListBotsResponse,
  PlatformBot,
} from '@devex-kit/backstage-plugin-platform-bots-common';
import { BotsList } from './BotsList';

export const BotsPage = () => {
  const discovery = useApi(discoveryApiRef);
  const { fetch } = useApi(fetchApiRef);
  const [bots, setBots] = useState<PlatformBot[]>();
  const [error, setError] = useState<string>();

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const baseUrl = await discovery.getBaseUrl('platform-bots');
      const res = await fetch(`${baseUrl}/bots`);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const body: ListBotsResponse = await res.json();
      if (!cancelled) setBots(body.items);
    })().catch(e => !cancelled && setError(String(e)));
    return () => {
      cancelled = true;
    };
  }, [discovery, fetch]);

  return (
    <div style={{ padding: 24 }}>
      <Text variant="title-medium" as="h2">
        Platform Bots
      </Text>
      {error ? <Text color="danger">{error}</Text> : <BotsList bots={bots} />}
    </div>
  );
};
