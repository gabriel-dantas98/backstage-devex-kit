import {
  feedHref,
  feedSections,
  normalizeEntityRef,
  type FeedItem,
} from './sections';

const item = (id: string, over: Partial<FeedItem> = {}): FeedItem => ({
  id,
  title: id,
  audience: { type: 'everyone' },
  action: { label: 'Open', href: '/ui-kit/pipelines' },
  ...over,
});
const entries = (...items: FeedItem[]) =>
  items.map(value => ({ sourceId: 's', sourceTitle: 'Source', item: value }));
const payments = { type: 'entity', entityRef: 'payments-api' } as const;
const owner = {
  ownedEntityRefs: ['component:default/payments-api'],
  starredEntityRefs: [],
};
const fan = {
  ownedEntityRefs: [],
  starredEntityRefs: ['Component:default/Payments-API'],
};
const nobody = { ownedEntityRefs: [], starredEntityRefs: [] };
const titles = (rows: { title: string }[]) => rows.map(row => row.title);

describe('feedSections', () => {
  it('sends an action on an owned service to Needs you, and the rest to its services', () => {
    const result = feedSections(
      entries(
        item('failed', { audience: payments, needsAction: true }),
        item('changed', { audience: payments }),
      ),
      owner,
    );
    expect(result.needsYou).toEqual([
      expect.objectContaining({
        title: 'failed',
        reason: 'Your team owns payments-api',
        entityRef: 'component:default/payments-api',
      }),
    ]);
    expect(titles(result.yourServices)).toEqual(['changed']);
  });

  it('never asks someone who only starred a service to act', () => {
    const result = feedSections(
      entries(item('failed', { audience: payments, needsAction: true })),
      fan,
    );
    expect(result.needsYou).toEqual([]);
    expect(result.yourServices[0].reason).toBe('You starred payments-api');
  });

  it('prefers ownership when the service is owned and starred', () => {
    const result = feedSections(entries(item('x', { audience: payments })), {
      ...owner,
      starredEntityRefs: fan.starredEntityRefs,
    });
    expect(result.yourServices.map(row => row.reason)).toEqual([
      'Your team owns payments-api',
    ]);
  });

  it('keeps personal and company-wide items and drops unrelated services', () => {
    const result = feedSections(
      entries(
        item('mine', { audience: { type: 'user', reason: 'Assigned to you' } }),
        item('all', { needsAction: true }),
        item('other', { audience: payments, needsAction: true }),
      ),
      nobody,
    );
    expect(result.needsYou[0].reason).toBe('Assigned to you');
    expect(result.yourServices).toEqual([]);
    expect(titles(result.engineering)).toEqual(['all']);
    expect(result.engineering[0].reason).toBe('For all of engineering');
  });

  it('sorts newest first and leaves items without a valid date last', () => {
    const result = feedSections(
      entries(
        item('undated'),
        item('old', { occurredAt: '2026-12-01T00:00:00Z' }),
        item('broken', { occurredAt: 'yesterday' }),
        item('new', { occurredAt: '2026-12-02T00:00:00-03:00' }),
      ),
      nobody,
    );
    expect(titles(result.engineering)).toEqual([
      'new',
      'old',
      'undated',
      'broken',
    ]);
    expect(result.engineering[3].occurredAt).toBeUndefined();
  });

  it('keeps equal ids from different sources and drops repeats in one source', () => {
    const [first] = entries(item('1'));
    const result = feedSections(
      [first, first, { ...first, sourceId: 'other' }],
      nobody,
    );
    expect(result.engineering).toHaveLength(2);
  });

  it('shows an item with an unsafe link without its action', () => {
    const [row] = feedSections(
      entries(item('x', { action: { label: 'Go', href: 'data:text/html,x' } })),
      nobody,
    ).engineering;
    expect(row.title).toBe('x');
    expect(row.action).toBeUndefined();
  });
});

it.each([
  ['payments-api', 'component:default/payments-api'],
  ['ops/payments-api', 'component:ops/payments-api'],
  ['Component:Default/Payments-API', 'component:default/payments-api'],
  ['group:team-payments', 'group:default/team-payments'],
])('normalizes %s', (ref, expected) => {
  expect(normalizeEntityRef(ref)).toBe(expected);
});

it.each([
  ['/ui-kit/pipelines?a=1#b', '/ui-kit/pipelines?a=1#b', false],
  ['https://example.com/a', 'https://example.com/a', true],
])('accepts %s', (href, expected, external) => {
  expect(feedHref(href)).toEqual({ href: expected, external });
});

it.each([
  '//evil.example',
  '/\\evil.example',
  '/.//evil.example',
  '/\t/evil.example',
  'data:text/html,x',
  'catalog',
  '',
])('rejects %j', href => {
  expect(feedHref(href)).toBeUndefined();
});
