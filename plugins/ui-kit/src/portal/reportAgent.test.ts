import { EventType } from '@ag-ui/core';
import { parseReport, runReport, savedReports, title } from './reportAgent';

async function run(content: string, getEntityFacets: jest.Mock) {
  const result = [];
  const stream = runReport(
    { getEntityFacets, queryEntities: jest.fn() },
    {
      threadId: 'home',
      runId: 'run-1',
      messages: [{ role: 'user', id: 'request', content }],
      tools: [],
      context: [],
    },
  );
  for await (const event of stream) result.push(event);
  return result;
}

describe('home report agent', () => {
  it('requests only the selected facet and streams sorted counts', async () => {
    const getEntityFacets = jest.fn().mockResolvedValue({
      facets: {
        'spec.owner': [
          { value: 'web', count: 1 },
          { value: 'core', count: 4 },
        ],
      },
    });
    const events = await run(
      'Serviços em produção por equipe',
      getEntityFacets,
    );
    expect(getEntityFacets).toHaveBeenCalledWith({
      facets: ['spec.owner'],
      filter: {
        kind: 'Component',
        'spec.type': 'service',
        'spec.lifecycle': 'production',
      },
    });
    expect(events).toEqual([
      { type: EventType.RUN_STARTED, threadId: 'home', runId: 'run-1' },
      {
        type: EventType.STATE_SNAPSHOT,
        snapshot: {
          spec: {
            group: 'owner',
            view: 'bars',
            production: true,
            services: true,
          },
          rows: [
            { value: 'core', count: 4 },
            { value: 'web', count: 1 },
          ],
        },
      },
      { type: EventType.RUN_FINISHED, threadId: 'home', runId: 'run-1' },
    ]);
  });

  it('rejects unsupported requests before querying the catalog', async () => {
    const read = jest.fn();
    const events = await run('Deployments by owner last month', read);
    expect(events.map(event => event.type)).toEqual([
      EventType.RUN_STARTED,
      EventType.RUN_ERROR,
    ]);
    expect(read).not.toHaveBeenCalled();
  });

  it('keeps private provider errors out of the event stream', async () => {
    const events = await run(
      'Components by type',
      jest.fn().mockRejectedValue(new Error('private detail')),
    );
    expect(events.at(-1)).toEqual({
      type: EventType.RUN_ERROR,
      message: 'Could not read the catalog. Try again.',
    });
  });

  it('restores only bounded report definitions and discards cached data', () => {
    const spec = {
      group: 'lifecycle' as const,
      view: 'bars' as const,
      production: false,
      services: false,
    };
    expect(savedReports.parse([{ ...spec, rows: [1] }])).toEqual([spec]);
    expect(
      savedReports.safeParse([{ ...spec, group: 'private' }]).success,
    ).toBe(false);
    expect(savedReports.safeParse(Array(7).fill(spec)).success).toBe(false);
    expect(parseReport('Componentes por ciclo de vida')).toEqual(spec);
    expect(parseReport(title(spec))).toEqual(spec);
  });
});
