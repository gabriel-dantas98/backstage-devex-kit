import {
  EventType,
  type RunAgentInput,
  type RunStartedEvent,
  type RunFinishedEvent,
  type RunErrorEvent,
  type StateSnapshotEvent,
} from '@ag-ui/core';
import type { CatalogApi } from '@backstage/plugin-catalog-react';
import {
  catalogReport,
  type CatalogReport,
} from '@devex-kit/backstage-plugin-ui-kit-common';
import { z } from 'zod';

const groups = {
  owner: 'spec.owner',
  type: 'spec.type',
  lifecycle: 'spec.lifecycle',
};

const reportSpec = catalogReport.strip().extend({
  view: catalogReport.shape.view.default('bars'),
});
export type ReportSpec = CatalogReport;
export const savedReports = z.array(reportSpec).max(6);
export const snapshot = z.object({
  spec: reportSpec,
  rows: z.array(
    z.object({ value: z.string(), count: z.number().int().positive() }),
  ),
});
export type Report = z.infer<typeof snapshot>;

export function title(spec: ReportSpec) {
  const subject = spec.services ? 'Services' : 'Components';
  if (spec.view === 'total')
    return subject + (spec.production ? ' in production' : '');
  return `${subject}${spec.production ? ' in production' : ''} by ${
    spec.group
  }`;
}

// A small, explicit vocabulary keeps the local experiment reproducible.
export function parseReport(text: string): ReportSpec | undefined {
  const term = text
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
  const match = term.match(
    /^(?:(?:show|list|mostre|listar) )?(?:(components?|componentes?|services?|servicos?) )?(?:(?:in production|em producao) )?(?:by|por) (owner|team|equipe|time|responsavel|type|tipo|lifecycle|ciclo de vida)[?.]?$/,
  );
  if (!match) return undefined;
  let group: ReportSpec['group'] = 'owner';
  if (['type', 'tipo'].includes(match[2])) group = 'type';
  if (['lifecycle', 'ciclo de vida'].includes(match[2])) group = 'lifecycle';
  return {
    group,
    view: 'bars',
    services: Boolean(match[1]?.startsWith('servi')),
    production: /production|producao/.test(term),
  };
}

type Event =
  | RunStartedEvent
  | StateSnapshotEvent
  | RunFinishedEvent
  | RunErrorEvent;

export async function* runReport(
  catalog: Pick<CatalogApi, 'getEntityFacets' | 'queryEntities'>,
  input: RunAgentInput,
): AsyncGenerator<Event> {
  const { threadId, runId } = input;
  yield { type: EventType.RUN_STARTED, threadId, runId };
  const message = input.messages.at(-1);
  const saved = catalogReport.safeParse(input.state);
  const spec = saved.success
    ? saved.data
    : parseReport(
        message?.role === 'user' && typeof message.content === 'string'
          ? message.content
          : '',
      );
  if (!spec) {
    yield {
      type: EventType.RUN_ERROR,
      message:
        'Try “Services in production by owner”, “Components by lifecycle” or “Components by type”.',
    };
    return;
  }
  const field = groups[spec.group];
  try {
    const filter = {
      kind: 'Component',
      ...(spec.production && { 'spec.lifecycle': 'production' }),
      ...(spec.services && { 'spec.type': 'service' }),
    };
    let rows: Report['rows'];
    if (spec.view === 'total') {
      const { totalItems } = await catalog.queryEntities({
        filter,
        limit: 1,
        fields: ['kind'],
      });
      rows = totalItems ? [{ value: 'Total', count: totalItems }] : [];
    } else {
      const { facets } = await catalog.getEntityFacets({
        facets: [field],
        filter,
      });
      rows = [...(facets[field] ?? [])].sort(
        (a, b) => b.count - a.count || a.value.localeCompare(b.value),
      );
    }
    yield { type: EventType.STATE_SNAPSHOT, snapshot: { spec, rows } };
    yield { type: EventType.RUN_FINISHED, threadId, runId };
  } catch {
    yield {
      type: EventType.RUN_ERROR,
      message: 'Could not read the catalog. Try again.',
    };
  }
}
