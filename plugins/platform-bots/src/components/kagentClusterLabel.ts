import type { KagentClusterStatus } from '@devex-kit/backstage-plugin-platform-bots-common';

export const kagentClusterLabel = (status: KagentClusterStatus): string => {
  if (!status.configured) {
    return 'Cluster kagent não configurado. yarn dev:cluster up';
  }
  if (!status.reachable) {
    return status.error
      ? `kagent inalcançável: ${status.error}`
      : 'kagent inalcançável';
  }
  const ready = status.pods.filter(pod => pod.ready).length;
  const agents = status.agents.length;
  const harnesses = status.harnesses.length;
  return `Cluster ${status.clusterName} · ${agents} ${
    agents === 1 ? 'agente' : 'agentes'
  } · ${harnesses} ${harnesses === 1 ? 'harness' : 'harnesses'} · ${ready}/${
    status.pods.length
  } pods prontos`;
};
