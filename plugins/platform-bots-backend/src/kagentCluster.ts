import { isIP } from 'node:net';
import https from 'node:https';
import type { KagentClusterStatus } from '@devex-kit/backstage-plugin-platform-bots-common';

/** Backstage kubernetes cluster name. Matches PlatformBot.placement.cluster. */
export const DEV_CLUSTER_NAME = 'dev';

const NAMESPACES = ['kagent', 'platform-bots'] as const;

export interface ConfigSlice {
  has(key: string): boolean;
  getString(key: string): string;
  getOptionalString(key: string): string | undefined;
  getConfigArray(key: string): ConfigSlice[];
}

export interface DevCluster {
  name: string;
  url: string;
  token: string;
  caData?: string;
}

export interface K8sResponse {
  status: number;
  body: string;
}

export type K8sGet = (path: string) => Promise<K8sResponse>;

export const unconfiguredKagentStatus = (): KagentClusterStatus => ({
  configured: false,
  reachable: false,
  clusterName: DEV_CLUSTER_NAME,
  pods: [],
  agents: [],
  harnesses: [],
});

/**
 * The dev cluster is the Backstage kubernetes cluster named `dev`
 * (`kubernetes.clusterLocatorMethods`). Same config the kubernetes plugin uses.
 */
export const readDevCluster = (config: ConfigSlice): DevCluster | undefined => {
  if (!config.has('kubernetes.clusterLocatorMethods')) return undefined;
  const selected =
    config.getOptionalString('platformBots.clusterName') ?? DEV_CLUSTER_NAME;
  const methods = config.getConfigArray('kubernetes.clusterLocatorMethods');
  for (const method of methods) {
    if (method.getString('type') !== 'config' || !method.has('clusters')) {
      continue;
    }
    const clusters = method.getConfigArray('clusters');
    const match = clusters.find(
      cluster => cluster.getString('name') === selected,
    );
    if (!match) continue;
    const token = match.getOptionalString('serviceAccountToken');
    const url = match.getString('url');
    if (!token || !url) return undefined;
    return {
      name: selected,
      url,
      token,
      caData: match.getOptionalString('caData'),
    };
  }
  return undefined;
};

const asRecord = (value: unknown): Record<string, unknown> | undefined =>
  typeof value === 'object' && value !== null && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : undefined;

const parseJson = (body: string): Record<string, unknown> | undefined => {
  try {
    return asRecord(JSON.parse(body) as unknown);
  } catch {
    return undefined;
  }
};

const podReady = (phase: string, containerStatuses: unknown): boolean => {
  if (phase === 'Succeeded') return true;
  if (!Array.isArray(containerStatuses) || containerStatuses.length === 0) {
    return false;
  }
  return containerStatuses.every(
    container => asRecord(container)?.ready === true,
  );
};

const parsePods = (
  body: string,
  namespace: string,
): KagentClusterStatus['pods'] => {
  const items = parseJson(body)?.items;
  if (!Array.isArray(items)) return [];
  return items.flatMap(item => {
    const metadata = asRecord(asRecord(item)?.metadata);
    const status = asRecord(asRecord(item)?.status);
    const name = metadata?.name;
    if (typeof name !== 'string') return [];
    const phase = typeof status?.phase === 'string' ? status.phase : 'Unknown';
    return [
      {
        namespace,
        name,
        phase,
        ready: podReady(phase, status?.containerStatuses),
      },
    ];
  });
};

const parseNamed = (
  body: string,
  namespace: string,
  kind: 'Agent' | 'Harness',
): KagentClusterStatus['agents'] => {
  const items = parseJson(body)?.items;
  if (!Array.isArray(items)) throw new Error('Lista de recursos inválida.');
  return items.flatMap(item => {
    const metadata = asRecord(asRecord(item)?.metadata);
    if (
      metadata?.deletionTimestamp ||
      (metadata?.namespace && metadata.namespace !== namespace)
    )
      return [];
    const name = metadata?.name;
    if (
      typeof name !== 'string' ||
      !/^([a-z0-9][-a-z0-9]*)(\.[a-z0-9][-a-z0-9]*)*$/.test(name)
    )
      return [];
    return [{ namespace, name, kind }];
  });
};

const preferredVersion = (body: string): string | undefined => {
  const version = asRecord(parseJson(body)?.preferredVersion)?.version;
  return typeof version === 'string' ? version : undefined;
};

export const loadKagentStatus = async (
  cluster: DevCluster,
  get: K8sGet,
): Promise<KagentClusterStatus> => {
  const empty: KagentClusterStatus = {
    configured: true,
    reachable: false,
    clusterName: cluster.name,
    pods: [],
    agents: [],
    harnesses: [],
  };
  try {
    const pods: KagentClusterStatus['pods'] = [];
    for (const namespace of NAMESPACES) {
      const res = await get(`/api/v1/namespaces/${namespace}/pods`);
      if (res.status === 404) continue;
      if (res.status !== 200) {
        return {
          ...empty,
          pods,
          error: `pods ${namespace}: HTTP ${res.status}`,
        };
      }
      pods.push(...parsePods(res.body, namespace));
    }

    const group = await get('/apis/api.kagent.dev');
    if (group.status !== 200) {
      return {
        ...empty,
        pods,
        error: `api.kagent.dev: HTTP ${group.status}`,
      };
    }
    const version = preferredVersion(group.body);
    if (!version) {
      return {
        ...empty,
        pods,
        error: 'api.kagent.dev has no preferred version',
      };
    }

    let hasAgentCollection = false;
    const agents: KagentClusterStatus['agents'] = [];
    const harnesses: KagentClusterStatus['harnesses'] = [];
    for (const namespace of NAMESPACES) {
      const agentRes = await get(
        `/apis/api.kagent.dev/${version}/namespaces/${namespace}/agents`,
      );
      if (agentRes.status === 200) {
        hasAgentCollection = true;
        agents.push(...parseNamed(agentRes.body, namespace, 'Agent'));
      } else if (agentRes.status !== 404) {
        return {
          ...empty,
          pods,
          agents,
          error: `agents ${namespace}: HTTP ${agentRes.status}`,
        };
      }

      const harnessRes = await get(
        `/apis/api.kagent.dev/${version}/namespaces/${namespace}/harnesses`,
      );
      if (harnessRes.status === 200) {
        harnesses.push(...parseNamed(harnessRes.body, namespace, 'Harness'));
      } else if (harnessRes.status !== 404) {
        return {
          ...empty,
          pods,
          agents,
          harnesses,
          error: `harnesses ${namespace}: HTTP ${harnessRes.status}`,
        };
      }
    }

    if (!hasAgentCollection) {
      return {
        ...empty,
        pods,
        harnesses,
        error: 'agents: HTTP 404 in all namespaces',
      };
    }
    return {
      configured: true,
      reachable: true,
      clusterName: cluster.name,
      pods,
      agents,
      harnesses,
    };
  } catch (err) {
    return {
      ...empty,
      error: err instanceof Error ? err.message : String(err),
    };
  }
};

export const createK8sGet = (cluster: DevCluster): K8sGet => {
  const ca = cluster.caData ? Buffer.from(cluster.caData, 'base64') : undefined;
  return path =>
    new Promise((resolve, reject) => {
      const url = new URL(path, cluster.url);
      const req = https.request(
        {
          protocol: url.protocol,
          hostname: url.hostname,
          port: url.port,
          path: `${url.pathname}${url.search}`,
          method: 'GET',
          headers: {
            Authorization: `Bearer ${cluster.token}`,
            Accept: 'application/json',
          },
          ca,
          servername: isIP(url.hostname) ? undefined : url.hostname,
          timeout: 10_000,
        },
        res => {
          const chunks: Buffer[] = [];
          res.on('data', (chunk: Buffer) => {
            chunks.push(chunk);
          });
          res.on('end', () => {
            resolve({
              status: res.statusCode ?? 0,
              body: Buffer.concat(chunks).toString('utf8'),
            });
          });
        },
      );
      req.on('error', reject);
      req.on('timeout', () => {
        req.destroy(new Error('kubernetes API timeout'));
      });
      req.end();
    });
};
