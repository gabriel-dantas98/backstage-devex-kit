import express from 'express';
import request from 'supertest';
import { mockServices } from '@backstage/backend-test-utils';
import { MiddlewareFactory } from '@backstage/backend-defaults/rootHttpRouter';
import { createRouter } from './router';

describe('platform-bots router', () => {
  let app: express.Express;

  beforeAll(async () => {
    app = express();
    app.use(await createRouter({ logger: mockServices.logger.mock() }));
    app.use(
      MiddlewareFactory.create({
        logger: mockServices.logger.mock(),
        config: mockServices.rootConfig(),
      }).error(),
    );
  });

  it('GET /health', async () => {
    const res = await request(app).get('/health');
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ status: 'ok' });
  });

  it('GET /bots lists seeded bots', async () => {
    const res = await request(app).get('/bots');
    expect(res.status).toBe(200);
    expect(res.body.items.map((b: { id: string }) => b.id)).toEqual([
      'deploy-bot',
      'cost-bot',
      'drift-bot',
    ]);
  });

  it('GET /bots/:id returns 404 for unknown bot', async () => {
    const res = await request(app).get('/bots/nope');
    expect(res.status).toBe(404);
  });
});
