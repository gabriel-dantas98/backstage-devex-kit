import express from 'express';
import request from 'supertest';
import { mockServices } from '@backstage/backend-test-utils';
import { MiddlewareFactory } from '@backstage/backend-defaults/rootHttpRouter';
import { createRouter } from './router';
import { runAgent } from './agUi';

const transport =
  (events: unknown[], finish = true): typeof fetch =>
  async (_url, init) => {
    const { runId, threadId } = JSON.parse(String(init?.body));
    const payload = [
      ...events,
      ...(finish
        ? [
            {
              type: 'RUN_FINISHED',
              runId,
              threadId,
              usage: [
                { inputTokens: 12, outputTokens: 8, cachedInputTokens: 4 },
                { inputTokens: 2, outputTokens: 2 },
              ],
            },
          ]
        : []),
    ];
    return new Response(
      payload.map(e => `data: ${JSON.stringify(e)}\r\n\r\n`).join(''),
      { headers: { 'content-type': 'text/event-stream' } },
    );
  };
const fixture = async (
  status = 200,
  names = ['inspector'],
  gateway?: string,
  secondNamespace = 200,
) => {
  const config = mockServices.rootConfig({
    data: {
      platformBots: {
        clusterName: 'test',
        ...(gateway ? { agUi: { baseUrl: gateway } } : {}),
      },
      kubernetes: {
        clusterLocatorMethods: [
          {
            type: 'config',
            clusters: [
              {
                name: 'test',
                url: 'https://cluster.invalid',
                serviceAccountToken: 'private',
              },
            ],
          },
        ],
      },
    },
  });
  const logger = mockServices.logger.mock();
  const app = express();
  const agentFetch = jest.fn(
    transport([{ type: 'TEXT_MESSAGE_CONTENT', delta: 'Concluído' }]),
  );
  app.use(
    await createRouter({
      logger,
      config,
      agentFetch,
      k8sGet: async path => {
        if (path.endsWith('/api.kagent.dev'))
          return {
            status: 200,
            body: JSON.stringify({ preferredVersion: { version: 'v1alpha3' } }),
          };
        if (path.endsWith('/kagent/agents'))
          return {
            status,
            body: JSON.stringify({
              items: names.map(name => ({ metadata: { name } })),
            }),
          };
        return {
          status: path.endsWith('/agents') ? secondNamespace : 200,
          body: '{"items":[]}',
        };
      },
    }),
  );
  app.use(MiddlewareFactory.create({ logger, config }).error());
  return { app, agentFetch };
};
it('uses only discovered agents, rejects demo IDs and disables writes without a gateway', async () => {
  const { app } = await fixture();
  const list = await request(app).get('/bots').expect(200);
  expect(list.body.items.map((b: { id: string }) => b.id)).toEqual([
    'kagent:inspector',
  ]);
  expect(list.body.cluster).toEqual((await request(app).get('/kagent')).body);
  expect(list.body.items[0].status).toBe('unknown');
  expect(list.body.items[0].runtime).toBe('discovery');
  await request(app).get('/bots/deploy-bot/messages').expect(404);
  await request(app).post('/bots').send({ name: 'fake' }).expect(403);
  await request(app)
    .post('/bots/kagent%3Ainspector/messages')
    .send({ text: 'test' })
    .expect(403);
});
it('distinguishes an empty inventory from an outage and never substitutes seeds', async () => {
  const empty = await fixture(200, []);
  const list = await request(empty.app).get('/bots').expect(200);
  expect(list.body.items).toEqual([]);
  const partial = await fixture(404);
  await request(partial.app).get('/bots').expect(200);
  const missing = await fixture(404, [], undefined, 404);
  await request(missing.app).get('/bots').expect(503);
  const offline = await fixture(503);
  await request(offline.app).get('/bots').expect(503);
});
it('revalidates the agent before forwarding text without Kubernetes credentials', async () => {
  const { app, agentFetch } = await fixture(
    200,
    ['inspector'],
    'https://agent.invalid/gateway',
  );
  await request(app)
    .post('/bots/deploy-bot/messages')
    .send({ text: 'hello' })
    .expect(404);
  expect(agentFetch).not.toHaveBeenCalled();
  const result = await request(app)
    .post('/bots/kagent%3Ainspector/messages')
    .send({ text: 'hello' })
    .expect(201);
  expect(result.body.botMessage.text).toBe('Concluído');
  const [url, init] = agentFetch.mock.calls[0]!;
  expect(String(url)).toBe('https://agent.invalid/gateway/kagent/inspector');
  expect(JSON.stringify(init)).not.toContain('private');
});
it('measures backend TTFT, counts terminal usage once and accepts only constrained charts', async () => {
  const url = new URL('http://localhost');
  const events = [
    { type: 'TOOL_CALL_START', toolCallId: '1', toolCallName: 'get_status' },
    { type: 'TOOL_CALL_ARGS', delta: 'private' },
    { type: 'TOOL_CALL_END', toolCallId: '1' },
    { type: 'TOOL_CALL_RESULT', toolCallId: '1', content: 'private' },
    { type: 'TEXT_MESSAGE_CONTENT', delta: 'Olá' },
    {
      type: 'STATE_SNAPSHOT',
      snapshot: {
        artifacts: [
          {
            id: '1',
            kind: 'bar',
            title: 'Pod',
            summary: 'Current pods',
            rows: [{ label: 'api', value: 2 }],
          },
          { kind: 'script', body: 'private' },
        ],
      },
    },
  ];
  const clock = [0, 5, 65, 120, 1000];
  const { botMessage } = await runAgent(
    url,
    'a',
    'status',
    transport(events),
    () => clock.shift()!,
  );
  expect(botMessage.metrics).toEqual({
    elapsedMs: 1000,
    firstTextMs: 120,
    inputTokens: 14,
    outputTokens: 10,
    totalTokens: 24,
    calls: [
      { id: '1', name: 'get_status', status: 'returned', durationMs: 60 },
    ],
  });
  expect(botMessage.artifacts).toHaveLength(1);
  expect(JSON.stringify(botMessage)).not.toContain('private');
});
it('keeps a tool-only response visible even with metrics hidden', async () => {
  const { botMessage } = await runAgent(
    new URL('http://localhost'),
    'a',
    'status',
    transport([
      { type: 'TOOL_CALL_START', toolCallId: '1', toolCallName: 'list_pods' },
      { type: 'TOOL_CALL_RESULT', toolCallId: '1', content: 'private' },
    ]),
  );
  expect(botMessage.text).toBe('Execução concluída sem resposta em texto.');
  expect(JSON.stringify(botMessage)).not.toContain('private');
});
it('rejects truncated streams instead of showing a partial answer', async () => {
  await expect(
    runAgent(
      new URL('http://localhost'),
      'a',
      'hi',
      transport([{ type: 'TEXT_MESSAGE_CONTENT', delta: 'partial' }], false),
    ),
  ).rejects.toThrow(/AG-UI/);
});
