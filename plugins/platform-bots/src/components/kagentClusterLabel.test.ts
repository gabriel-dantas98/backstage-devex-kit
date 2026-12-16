import { kagentClusterLabel } from './kagentClusterLabel';

const base = {
  clusterName: 'dev',
  pods: [],
  agents: [],
  harnesses: [],
};

describe('kagentClusterLabel', () => {
  it('tells you to bring the cluster up', () => {
    expect(
      kagentClusterLabel({ ...base, configured: false, reachable: false }),
    ).toBe('Cluster kagent não configurado. yarn dev:cluster up');
  });

  it('counts ready pods when the API answers', () => {
    expect(
      kagentClusterLabel({
        ...base,
        configured: true,
        reachable: true,
        pods: [
          { namespace: 'kagent', name: 'a', phase: 'Running', ready: true },
          { namespace: 'kagent', name: 'b', phase: 'Pending', ready: false },
        ],
        harnesses: [
          { namespace: 'kagent', name: 'kagent-default', kind: 'Harness' },
        ],
      }),
    ).toBe('kagent no cluster dev: 0 agents, 1 harnesses, 1/2 pods prontos');
  });
});
