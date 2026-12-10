import {
  loadKagentStatus,
  readDevCluster,
  type ConfigSlice,
  type K8sGet,
} from './kagentCluster';

const optionalString = (key: string): string | undefined => {
  if (key === 'serviceAccountToken') return 'token';
  return undefined;
};

const clusterLeaf = (): ConfigSlice => ({
  has: () => false,
  getString: key => {
    if (key === 'name') return 'dev';
    if (key === 'url') return 'https://127.0.0.1:6443';
    throw new Error(key);
  },
  getOptionalString: optionalString,
  getConfigArray: () => [],
});

const clusterMethod = (): ConfigSlice => ({
  has: key => key === 'clusters',
  getString: key => {
    if (key === 'type') return 'config';
    throw new Error(key);
  },
  getOptionalString: () => undefined,
  getConfigArray: key => {
    if (key === 'clusters') return [clusterLeaf()];
    return [];
  },
});

const clusterConfig = (): ConfigSlice => ({
  has: key => key === 'kubernetes.clusterLocatorMethods',
  getString: () => {
    throw new Error('unused');
  },
  getOptionalString: () => undefined,
  getConfigArray: key => {
    if (key === 'kubernetes.clusterLocatorMethods') return [clusterMethod()];
    return [];
  },
});

describe('readDevCluster', () => {
  it('reads the cluster named dev', () => {
    expect(readDevCluster(clusterConfig())).toEqual({
      name: 'dev',
      url: 'https://127.0.0.1:6443',
      token: 'token',
      caData: undefined,
    });
  });

  it('is absent without kubernetes config', () => {
    const config: ConfigSlice = {
      has: () => false,
      getString: () => '',
      getOptionalString: () => undefined,
      getConfigArray: () => [],
    };
    expect(readDevCluster(config)).toBeUndefined();
  });
});

describe('loadKagentStatus', () => {
  const cluster = {
    name: 'dev',
    url: 'https://127.0.0.1:6443',
    token: 'token',
  };

  it('lists pods, agents, and harnesses', async () => {
    const get: K8sGet = async path => {
      if (path.endsWith('/pods')) {
        return {
          status: 200,
          body: JSON.stringify({
            items: [
              {
                metadata: { name: 'kagent-controller' },
                status: {
                  phase: 'Running',
                  containerStatuses: [{ ready: true }],
                },
              },
            ],
          }),
        };
      }
      if (path === '/apis/api.kagent.dev') {
        return {
          status: 200,
          body: JSON.stringify({ preferredVersion: { version: 'v1alpha3' } }),
        };
      }
      if (path.endsWith('/agents')) {
        return {
          status: 200,
          body: JSON.stringify({
            items: [{ metadata: { name: 'assistant' } }],
          }),
        };
      }
      if (path.endsWith('/harnesses')) {
        return {
          status: 200,
          body: JSON.stringify({
            items: [{ metadata: { name: 'kagent-default' } }],
          }),
        };
      }
      return { status: 404, body: '' };
    };

    const status = await loadKagentStatus(cluster, get);
    expect(status.reachable).toBe(true);
    expect(status.pods.map(pod => pod.name)).toEqual([
      'kagent-controller',
      'kagent-controller',
    ]);
    expect(status.agents).toHaveLength(2);
    expect(status.harnesses[0]).toMatchObject({
      name: 'kagent-default',
      kind: 'Harness',
    });
  });

  it('reports an unreachable API without throwing', async () => {
    const get: K8sGet = async () => {
      throw new Error('connect ECONNREFUSED');
    };
    const status = await loadKagentStatus(cluster, get);
    expect(status.configured).toBe(true);
    expect(status.reachable).toBe(false);
    expect(status.error).toContain('ECONNREFUSED');
  });
});
