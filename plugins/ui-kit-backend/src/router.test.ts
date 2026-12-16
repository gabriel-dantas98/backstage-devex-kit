import { once } from 'node:events';
import { createServer } from 'node:http';
import express from 'express';
import request from 'supertest';
import {
  mockCredentials,
  mockErrorHandler,
  mockServices,
} from '@backstage/backend-test-utils';
import { ConfigReader } from '@backstage/config';
import { createRouter } from './router';

const user = 'user:default/dev';
const service = {
  id: 'orders',
  name: 'Orders API',
  owner: 'Checkout',
  environment: 'production',
};
const traceId = '1234567890abcdef1234567890abcdef';
const selector = '{service_name="orders"}';
const deploymentPath = '/apis/apps/v1/namespaces/checkout/deployments/orders';

function appFor(config: ConfigReader) {
  const app = express();
  app.use(
    createRouter({
      config,
      httpAuth: mockServices.httpAuth({
        defaultCredentials: mockCredentials.none(),
      }),
      logger: mockServices.logger.mock(),
    }),
  );
  app.use(mockErrorHandler());
  return app;
}

describe('developer hub router', () => {
  const calls: string[] = [];
  const upstream = express();
  const server = createServer(upstream);
  let app: express.Express;
  const get = (path: string) =>
    request(app)
      .get(path)
      .set('Authorization', mockCredentials.user.header(user));

  beforeAll(async () => {
    upstream.use((req, _res, next) => {
      calls.push(req.originalUrl);
      next();
    });
    upstream.get(deploymentPath, (req, res) => {
      if (req.headers.authorization || req.headers.cookie) {
        res.sendStatus(403);
        return;
      }
      res.json({
        metadata: { name: 'orders', namespace: 'checkout' },
        spec: {
          replicas: 3,
          template: {
            spec: {
              containers: [
                {
                  image: 'orders:7',
                  env: [{ name: 'PRIVATE', value: 'omit' }],
                },
              ],
            },
          },
        },
        status: { readyReplicas: 2, updatedReplicas: 1 },
      });
    });
    upstream.get('/api/v1/applications/orders', (_req, res) => {
      res.redirect('/private-provider-details');
    });
    upstream.get('/loki/api/v1/query_range', (_req, res) => {
      res.json({
        status: 'success',
        data: {
          resultType: 'streams',
          result: [
            {
              stream: { service_name: 'orders' },
              values: [
                [
                  String(BigInt(Date.now()) * 1000000n),
                  'timeout',
                  { trace_id: traceId },
                ],
              ],
            },
          ],
        },
      });
    });
    upstream.get(`/api/traces/${traceId}`, (_req, res) => {
      res.json({
        resourceSpans: [
          {
            scopeSpans: [
              {
                spans: [
                  {
                    traceId,
                    spanId: '1122334455667788',
                    name: 'checkout',
                    startTimeUnixNano: '1000000',
                    endTimeUnixNano: '5000000',
                  },
                ],
              },
            ],
          },
        ],
      });
    });

    server.listen(0, '127.0.0.1');
    await once(server, 'listening');
    const address = server.address();
    if (!address || typeof address === 'string')
      throw new Error('No HTTP listener');
    const baseUrl = `http://127.0.0.1:${address.port}`;
    const kubernetes = { baseUrl, namespace: 'checkout', deployment: 'orders' };
    app = appFor(
      new ConfigReader({
        developerHub: {
          services: [
            {
              ...service,
              allowedUsers: [user],
              kubernetes,
              argo: { baseUrl, application: 'orders' },
              loki: { baseUrl, query: selector },
              tempo: { baseUrl },
            },
            {
              ...service,
              id: 'restricted',
              allowedUsers: ['user:default/ops'],
              kubernetes,
            },
          ],
        },
      }),
    );
  });

  beforeEach(() => {
    calls.length = 0;
  });
  afterAll(async () => {
    await new Promise<void>(resolve => server.close(() => resolve()));
  });

  it('requires a Backstage user even for the directory', async () => {
    await request(app).get('/services').expect(401);
    await request(app)
      .get('/services/orders/kubernetes')
      .set('Authorization', mockCredentials.service.header())
      .expect(403);
    expect(calls).toEqual([]);
  });

  it('only lists authorized services and public metadata', async () => {
    const result = await get('/services').expect(200);
    expect(result.body).toEqual([
      { ...service, sources: ['kubernetes', 'argo', 'loki', 'tempo'] },
    ]);
    expect(result.headers['cache-control']).toContain('no-store');
    expect(calls).toEqual([]);
  });

  it('returns an empty directory without configuration', async () => {
    const result = await request(appFor(new ConfigReader({})))
      .get('/services')
      .set('Authorization', mockCredentials.user.header(user))
      .expect(200);
    expect(result.body).toEqual([]);
  });

  it('does not query providers for forbidden services or unavailable sources', async () => {
    await get('/services/restricted/kubernetes').expect(404);
    await get('/services/missing/kubernetes').expect(404);
    await get('/services/orders/prometheus').expect(404);
    await get('/services/orders/tempo/not-a-trace').expect(404);
    expect(calls).toEqual([]);
  });

  it('isolates a provider redirect and reads only the configured deployment without forwarding user credentials', async () => {
    await get('/services/orders/argo').expect(502, {
      error: 'Source unavailable',
    });
    await get('/services/orders/kubernetes')
      .set('Cookie', 'session=local')
      .query({ namespace: 'other', deployment: 'other' })
      .expect(200, {
        namespace: 'checkout',
        name: 'orders',
        desired: 3,
        ready: 2,
        updated: 1,
        images: ['orders:7'],
      });
    expect(calls).toEqual(['/api/v1/applications/orders', deploymentPath]);
  });

  it('uses the configured Loki query to authorize each Tempo lookup', async () => {
    await get(`/services/orders/tempo/${'a'.repeat(32)}`)
      .query({ query: '{service_name="other"}' })
      .expect(404);
    const result = await get(`/services/orders/tempo/${traceId}`).expect(200);
    expect(result.body).toMatchObject({
      id: traceId,
      spans: [{ operation: 'checkout', durationMs: 4 }],
    });
    const urls = calls.map(path => new URL(path, 'http://localhost'));
    expect(urls.map(url => url.pathname)).toEqual([
      '/loki/api/v1/query_range',
      '/loki/api/v1/query_range',
      `/api/traces/${traceId}`,
    ]);
    expect(urls[0].searchParams.get('query')).toBe(selector);
    expect(urls[1].searchParams.get('query')).toBe(selector);
  });
});
