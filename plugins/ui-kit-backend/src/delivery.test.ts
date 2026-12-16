import { ConfigReader } from '@backstage/config';
import { application, pullRequest, workload } from './delivery';

const k8s = new ConfigReader({ namespace: 'team-a', deployment: 'orders.api' });
const argo = new ConfigReader({ application: 'orders-api' });
const repository = 'team-a/orders.api';
const github = new ConfigReader({ repository });
const pr = {
  number: 17,
  title: 'Change timeout',
  state: 'open',
  draft: true,
  head: { ref: 'fix/timeout' },
  base: { ref: 'main' },
  user: { login: 'ana' },
  body: 'Bump the timeout.',
  url: 'https://untrusted.example',
};

describe('Kubernetes Deployment', () => {
  const resource = {
    metadata: {
      namespace: 'team-a',
      name: 'orders.api',
      annotations: { key: 'sensitive' },
    },
    spec: {
      replicas: 3,
      template: {
        spec: {
          containers: [
            { image: 'app:v2', env: [{ name: 'PRIVATE', value: 'sensitive' }] },
            { image: 'sidecar:v1' },
          ],
        },
      },
    },
    status: { readyReplicas: 2, updatedReplicas: 1 },
  };

  it('returns only deployment identity, counters and images', async () => {
    const read = jest.fn().mockResolvedValue(resource);
    expect(await workload(read, k8s)).toEqual({
      namespace: 'team-a',
      name: 'orders.api',
      desired: 3,
      ready: 2,
      updated: 1,
      images: ['app:v2', 'sidecar:v1'],
    });
    expect(read).toHaveBeenCalledWith(
      '/apis/apps/v1/namespaces/team-a/deployments/orders.api',
    );
  });

  it('preserves a scale-to-zero and accepts omitted status counters', async () => {
    const read = jest.fn().mockResolvedValue({
      ...resource,
      spec: { ...resource.spec, replicas: 0 },
      status: {},
    });
    expect(await workload(read, k8s)).toMatchObject({
      desired: 0,
      ready: 0,
      updated: 0,
    });
  });

  it('rejects invalid counters and inconsistent namespaces', async () => {
    const read = jest
      .fn()
      .mockResolvedValueOnce({ ...resource, status: { readyReplicas: '0' } })
      .mockResolvedValueOnce({
        ...resource,
        metadata: { ...resource.metadata, namespace: 'other' },
      });
    await expect(workload(read, k8s)).rejects.toThrow();
    await expect(workload(read, k8s)).rejects.toThrow();
  });
});

describe('Argo CD Application', () => {
  it('shows the observed sync revision and health, excluding private spec values', async () => {
    const read = jest.fn().mockResolvedValue({
      metadata: { name: 'orders-api' },
      spec: { source: { helm: { values: 'sensitive' } } },
      status: {
        sync: { status: 'OutOfSync', revision: 'abc123' },
        health: { status: 'Degraded' },
      },
    });
    expect(await application(read, argo)).toEqual({
      name: 'orders-api',
      sync: 'OutOfSync',
      health: 'Degraded',
      revision: 'abc123',
    });
    expect(read).toHaveBeenCalledWith('/api/v1/applications/orders-api');
  });

  it('represents multiple sources and rejects a malformed response', async () => {
    const read = jest
      .fn()
      .mockResolvedValueOnce({
        metadata: { name: 'orders-api' },
        status: {
          sync: { status: 'Synced', revisions: ['rev1', 'rev2'] },
          health: { status: 'Healthy' },
        },
      })
      .mockResolvedValueOnce({ metadata: { name: 'orders-api' }, status: {} });
    expect((await application(read, argo)).revision).toBe('rev1, rev2');
    await expect(application(read, argo)).rejects.toThrow();
  });
});

describe('GitHub review', () => {
  it('finds the latest open PR and loads its files from the configured repository', async () => {
    const patch = '@@ -1 +1 @@\n-old\n+new';
    const read = jest
      .fn()
      .mockResolvedValueOnce([pr])
      .mockResolvedValueOnce([{ filename: 'app.ts', patch }]);
    expect(await pullRequest(read, github)).toEqual({
      repository,
      number: 17,
      title: pr.title,
      state: 'draft',
      author: 'ana',
      source: 'fix/timeout',
      target: 'main',
      description: pr.body,
      files: [{ path: 'app.ts', patch }],
      partial: false,
    });
    expect(read.mock.calls).toEqual([
      [
        '/repos/team-a/orders.api/pulls',
        { state: 'open', sort: 'updated', direction: 'desc', per_page: '1' },
      ],
      ['/repos/team-a/orders.api/pulls/17/files', { per_page: '31' }],
    ]);
  });

  it('handles repositories with no open PRs without fetching files', async () => {
    const read = jest.fn().mockResolvedValueOnce([]);
    expect(await pullRequest(read, github)).toBeNull();
    expect(read).toHaveBeenCalledTimes(1);
  });

  it('handles pinned, merged PRs and binary files', async () => {
    const read = jest
      .fn()
      .mockResolvedValueOnce({
        ...pr,
        state: 'closed',
        merged: true,
        user: null,
        body: null,
      })
      .mockResolvedValueOnce([{ filename: 'image.png' }]);
    expect(
      await pullRequest(read, new ConfigReader({ repository, number: 17 })),
    ).toMatchObject({
      state: 'merged',
      author: 'ghost',
      partial: true,
      files: [{ path: 'image.png' }],
    });
    expect(read).toHaveBeenNthCalledWith(
      1,
      '/repos/team-a/orders.api/pulls/17',
    );
  });

  it('marks incomplete previews and keeps patch and page budgets', async () => {
    const files = Array.from({ length: 31 }, (_, i) => ({
      filename: `app${i}`,
      patch: '\n+1234'.repeat(5000),
    }));
    const read = jest
      .fn()
      .mockResolvedValueOnce([pr])
      .mockResolvedValueOnce(files);
    const result = await pullRequest(read, github);
    expect(result?.partial).toBe(true);
    expect(result?.files).toHaveLength(30);
    expect(result?.files[0].patch).toHaveLength(24000);
    expect(result?.files[5].patch).toBeUndefined();
    expect(
      result?.files.reduce((sum, file) => sum + (file.patch?.length ?? 0), 0),
    ).toBe(120000);
  });

  it('rejects an unexpected PR number or a malformed response', async () => {
    const read = jest
      .fn()
      .mockResolvedValueOnce([{ ...pr, number: '../../next' }])
      .mockResolvedValueOnce(pr)
      .mockResolvedValueOnce([pr])
      .mockResolvedValueOnce([{ filename: 'file.ts', patch: {} }]);
    await expect(pullRequest(read, github)).rejects.toThrow();
    await expect(
      pullRequest(read, new ConfigReader({ repository, number: 18 })),
    ).rejects.toThrow();
    await expect(pullRequest(read, github)).rejects.toThrow();
    expect(read).toHaveBeenCalledTimes(4);
  });
});

it('rejects unsafe config segments before contacting providers', async () => {
  const read = jest.fn();
  await expect(
    workload(
      read,
      new ConfigReader({ namespace: '../other', deployment: 'api' }),
    ),
  ).rejects.toThrow();
  await expect(
    workload(read, new ConfigReader({ namespace: 'prod', deployment: '..' })),
  ).rejects.toThrow();
  await expect(
    application(read, new ConfigReader({ application: 'api?token=bad' })),
  ).rejects.toThrow();
  await expect(
    pullRequest(read, new ConfigReader({ repository: 'team/..' })),
  ).rejects.toThrow();
  await expect(
    pullRequest(read, new ConfigReader({ repository: 'team%2Fother/repo' })),
  ).rejects.toThrow();
  await expect(
    pullRequest(read, new ConfigReader({ repository, number: 0 })),
  ).rejects.toThrow();
  expect(read).not.toHaveBeenCalled();
});
