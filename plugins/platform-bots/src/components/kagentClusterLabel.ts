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
  return `kagent no cluster ${status.clusterName}: ${status.agents.length} agents, ${status.harnesses.length} harnesses, ${ready}/${status.pods.length} pods prontos`;
};
