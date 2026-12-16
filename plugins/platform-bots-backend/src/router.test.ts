import express from 'express';
import request from 'supertest';
import { mockServices } from '@backstage/backend-test-utils';
import { MiddlewareFactory } from '@backstage/backend-defaults/rootHttpRouter';
import { createRouter } from './router';

describe('platform-bots router', () => {
  let app: express.Express;

  beforeEach(async () => {
    app = express();
    app.use(await createRouter({ logger: mockServices.logger.mock() }));
    app.use(
      MiddlewareFactory.create({
        logger: mockServices.logger.mock(),
        config: mockServices.rootConfig(),
      }).error(),
    );
  });

  it('GET /media serves the local gif and rejects other names', async () => {
    const gif = await request(app).get('/media/rollout.gif');
    expect(gif.status).toBe(200);
    expect(gif.headers['content-type']).toMatch(/image\/gif/);
    expect(gif.body.length).toBeGreaterThan(10);
    const missing = await request(app).get('/media/../package.json');
    expect(missing.status).toBe(404);
    const mp4 = await request(app).get('/media/rollout.mp4');
    expect(mp4.status).toBe(200);
    expect(mp4.headers['content-type']).toMatch(/video\/mp4/);
  });

  it('GET /health', async () => {
    const res = await request(app).get('/health');
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ status: 'ok' });
  });

  it('GET /bots lists seeded bots and groups', async () => {
    const res = await request(app).get('/bots');
    expect(res.status).toBe(200);
    expect(res.body.items.map((bot: { id: string }) => bot.id)).toEqual([
      'deploy-bot',
      'docs-bot',
      'cost-bot',
      'drift-bot',
      'plantao-bot',
    ]);
    expect(res.body.groups.map((group: { id: string }) => group.id)).toEqual([
      'entrega',
      'finops',
      'plataforma',
    ]);
    expect(res.body.items[0].role).toBe('Release');
    expect(res.body.items[0].instructions).toContain('sexta');
    expect(res.body.items[0].avatarPreset).toBe('antena');
  });

  it('GET /bots/:id returns 404 for unknown bot', async () => {
    const res = await request(app).get('/bots/nope');
    expect(res.status).toBe(404);
  });

  it('POST /bots creates a bot in Meus bots', async () => {
    const res = await request(app)
      .post('/bots')
      .send({
        name: 'Auditor',
        role: 'Segurança',
        instructions: 'Revisa permissões novas no catálogo.',
        model: 'grok-4',
        toolIds: ['catalog.search'],
      });
    expect(res.status).toBe(201);
    expect(res.body.name).toBe('Auditor');
    expect(res.body.groupId).toBe('meus');
    expect(
      res.body.tools.find(
        (tool: { id: string }) => tool.id === 'catalog.search',
      ).enabled,
    ).toBe(true);
    expect(res.body.placement).toEqual({
      cluster: 'dev',
      namespace: 'platform-bots',
    });
    expect(res.body.modelConfig).toEqual({ name: 'grok-4' });
    expect(res.body.toolSources[0].kind).toBe('mcp');

    const list = await request(app).get('/bots');
    expect(list.body.groups.map((group: { id: string }) => group.id)).toContain(
      'meus',
    );
  });

  it('POST /bots rejects a name that is too long', async () => {
    const res = await request(app)
      .post('/bots')
      .send({
        name: 'A'.repeat(81),
        role: 'Cargo',
        instructions: 'Instruções curtas.',
        model: 'grok-4',
        toolIds: [],
      });
    expect(res.status).toBe(400);
  });

  it('POST /bots stores a catalog avatar and rejects a logo id', async () => {
    const ok = await request(app).post('/bots').send({
      name: 'Farol',
      role: 'Monitor',
      instructions: 'Observa métricas.',
      model: 'grok-4',
      toolIds: [],
      avatarPreset: 'farol',
    });
    expect(ok.status).toBe(201);
    expect(ok.body.avatarPreset).toBe('farol');

    const banned = await request(app).post('/bots').send({
      name: 'Marca',
      role: 'Monitor',
      instructions: 'Não usa logo.',
      model: 'grok-4',
      toolIds: [],
      avatarPreset: 'grafana',
    });
    expect(banned.status).toBe(400);
  });

  it('POST /bots rejects an unknown model', async () => {
    const res = await request(app).post('/bots').send({
      name: 'X',
      role: 'Y',
      instructions: 'Z',
      model: 'local',
      toolIds: [],
    });
    expect(res.status).toBe(400);
  });

  it('POST /bots/:id/messages returns activity and the reply', async () => {
    const res = await request(app)
      .post('/bots/deploy-bot/messages')
      .send({
        text: 'ping',
        attachments: [{ name: 'nota.txt', mediaType: 'text/plain' }],
      });
    expect(res.status).toBe(201);
    expect(res.body.userMessage.attachments[0].name).toBe('nota.txt');
    expect(res.body.botMessage.text).toContain('Registrei o pedido');
    expect(
      res.body.botMessage.activity.map(
        (event: { label: string }) => event.label,
      ),
    ).toContain('Pesquisando');
  });

  it('filters and deletes memory', async () => {
    const found = await request(app)
      .get('/bots/deploy-bot/memory')
      .query({ q: 'sexta' });
    expect(found.status).toBe(200);
    expect(found.body.items).toHaveLength(1);

    const removed = await request(app).delete(
      `/bots/deploy-bot/memory/${found.body.items[0].id}`,
    );
    expect(removed.status).toBe(204);

    const again = await request(app)
      .get('/bots/deploy-bot/memory')
      .query({ q: 'sexta' });
    expect(again.body.items).toHaveLength(0);
  });

  it('toggles a reaction and a routine', async () => {
    const reaction = await request(app)
      .post('/bots/deploy-bot/messages/m-deploy-2/reactions')
      .send({ emoji: '👀' });
    expect(reaction.status).toBe(200);
    expect(
      reaction.body.reactions.find(
        (item: { emoji: string }) => item.emoji === '👀',
      ).reactedByMe,
    ).toBe(true);

    const routine = await request(app)
      .patch('/bots/deploy-bot/routines/rot-deploy-1')
      .send({ enabled: false });
    expect(routine.status).toBe(200);
    expect(routine.body.enabled).toBe(false);
  });

  it('rejects an empty message', async () => {
    const res = await request(app)
      .post('/bots/cost-bot/messages')
      .send({ text: '   ' });
    expect(res.status).toBe(400);
  });

  it('GET /kagent is unconfigured without cluster config', async () => {
    const res = await request(app).get('/kagent');
    expect(res.status).toBe(200);
    expect(res.body.configured).toBe(false);
    expect(res.body.reachable).toBe(false);
  });
});
