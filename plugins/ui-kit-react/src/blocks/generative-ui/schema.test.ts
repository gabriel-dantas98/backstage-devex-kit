import { catalogPath, parseUiSpec, uiActionSchema } from './schema';

const dashboard = {
  type: 'ui',
  version: 1,
  root: {
    type: 'card',
    title: 'Week',
    children: [
      { type: 'stat', label: 'Build', value: '1842' },
      {
        type: 'chart',
        kind: 'bar',
        summary: 'Cost peaked on Thursday.',
        series: [{ key: 'usd', label: 'USD' }],
        points: [{ label: 'Thu', values: { usd: 180 } }],
      },
    ],
  },
};

describe('parseUiSpec', () => {
  it('accepts a version 1 dashboard', () => {
    expect(parseUiSpec(dashboard).success).toBe(true);
  });

  it('rejects the wrong version and a missing envelope', () => {
    expect(parseUiSpec({ ...dashboard, version: 2 }).success).toBe(false);
    expect(parseUiSpec({ type: 'card' }).success).toBe(false);
    expect(parseUiSpec('nope').success).toBe(false);
  });

  it('rejects action objects that carry extra fields', () => {
    const parsed = uiActionSchema.safeParse({
      type: 'demo',
      payload: { id: '1' },
      eval: 'alert(1)',
    });
    expect(parsed.success).toBe(false);
  });
});

describe('catalogPath', () => {
  it('builds a catalog path from a ref and ignores junk', () => {
    expect(catalogPath('component:default/payments-api')).toBe(
      '/catalog/default/component/payments-api',
    );
    expect(catalogPath(['java', 'script:alert(1)'].join(''))).toBeUndefined();
  });
});
