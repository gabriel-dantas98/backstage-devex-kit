import type { PipelineRun } from '@devex-kit/backstage-plugin-ui-kit-react';
import { announcementItems, announcementSchema } from './announcements';
import { catalogItems } from './catalog';
import { pipelineItems } from './pipelines';

const run = (
  status: PipelineRun['status'],
  hour: number,
  over: Partial<PipelineRun> = {},
): PipelineRun => ({
  id: `${hour}`,
  pipeline: 'build-and-test',
  branch: 'main',
  commit: 'abc1234',
  actor: 'eva',
  status,
  durationSec: 60,
  startedAt: `2026-12-20T${String(hour).padStart(2, '0')}:00:00Z`,
  entityRef: 'component:default/payments-api',
  ...over,
});
const main = ['main', 'master'];

describe('pipelineItems', () => {
  it('counts the failures since the last success, in any input order', () => {
    const items = pipelineItems(
      [
        run('failed', 9),
        run('failed', 1),
        run('success', 2),
        run('running', 12),
        run('failed', 11),
        run('canceled', 10),
      ],
      main,
    );
    expect(items).toEqual([
      expect.objectContaining({
        title: 'build-and-test failed 2 times on main',
        needsAction: true,
        occurredAt: '2026-12-20T11:00:00Z',
      }),
      expect.objectContaining({
        id: 'total',
        title: '1 pipeline is failing on main or master',
        audience: { type: 'everyone' },
        occurredAt: '2026-12-20T11:00:00Z',
      }),
    ]);
  });

  it('is quiet after a recovery and before any run finishes', () => {
    expect(pipelineItems([run('success', 9), run('failed', 8)], main)).toEqual(
      [],
    );
    expect(pipelineItems([run('running', 9)], main)).toEqual([]);
  });

  it('does not ask for action on other branches or count them in the total', () => {
    const items = pipelineItems([run('failed', 9, { branch: 'feat/x' })], main);
    expect(items).toHaveLength(1);
    expect(items[0]).toMatchObject({
      title: 'build-and-test failed once on feat/x',
      needsAction: false,
    });
  });

  it('counts runs without a service only in the total', () => {
    const items = pipelineItems(
      [
        run('failed', 9, { entityRef: undefined }),
        run('failed', 8, { entityRef: 'other' }),
      ],
      main,
    );
    expect(items.map(({ title }) => title)).toEqual([
      'build-and-test failed once on main',
      '2 pipelines are failing on main or master',
    ]);
  });
});

it('reports orphans and processing errors with no date', () => {
  const entity = (name: string, annotations = {}, status = {}) => ({
    apiVersion: 'v1',
    kind: 'Component',
    metadata: { name, annotations },
    status,
  });
  const problem = (level: string) => ({
    items: [{ type: 'backstage.io/catalog-processing', level, message: 'x' }],
  });
  const items = catalogItems([
    entity('fine'),
    entity('orphan', { 'backstage.io/orphan': 'true' }),
    entity('broken', {}, problem('error')),
    entity('warned', {}, problem('warning')),
  ]);
  expect(items.map(({ title }) => title)).toEqual([
    'orphan lost its catalog source',
    'broken has a catalog processing error',
  ]);
  expect(items[0]).toMatchObject({
    needsAction: true,
    action: { href: '/catalog/default/component/orphan' },
  });
  expect(items[0].occurredAt).toBeUndefined();
});

it('shows announcements only between publication and expiry', () => {
  const at = (title: string, publishedAt: string, expiresAt?: string) => ({
    title,
    href: 'https://example.com',
    publishedAt,
    expiresAt,
  });
  const items = announcementItems(
    [
      at('open', '2026-12-01T00:00:00Z'),
      at('current', '2026-12-01T00:00:00Z', '2026-12-30T00:00:00Z'),
      at('expired', '2026-12-01T00:00:00Z', '2026-12-24T00:00:00Z'),
      at('future', '2026-12-25T00:00:00Z'),
    ],
    Date.parse('2026-12-24T00:00:00Z'),
  );
  expect(items.map(({ title }) => title)).toEqual(['open', 'current']);
});

it('rejects an announcement whose date cannot be compared', () => {
  expect(
    announcementSchema.safeParse([
      { title: 'x', href: '/x', publishedAt: 'tomorrow' },
    ]).success,
  ).toBe(false);
});
