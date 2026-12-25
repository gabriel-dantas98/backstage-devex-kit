import { z } from 'zod/v4';
import {
  ApiBlueprint,
  createExtensionInput,
  errorApiRef,
  type ApiHolder,
  type ApiRef,
} from '@backstage/frontend-plugin-api';
import { catalogApiRef } from '@backstage/plugin-catalog-react';
import {
  feedApiRef,
  FeedSourceBlueprint,
  pipelinesApiRef,
  type FeedSource,
} from '@devex-kit/backstage-plugin-ui-kit-react';
import { announcementItems, announcementSchema } from './announcements';
import { catalogItems } from './catalog';
import { pipelineItems } from './pipelines';

function need<T>(apis: ApiHolder, ref: ApiRef<T>): T {
  const api = apis.get(ref);
  if (!api) throw new Error(`No implementation for ${ref.id}`);
  return api;
}

export const feedApi = ApiBlueprint.makeWithOverrides({
  name: 'feed',
  inputs: {
    sources: createExtensionInput([FeedSourceBlueprint.dataRefs.source]),
  },
  factory(originalFactory, { inputs }) {
    const sources = new Map<string, FeedSource>();
    const repeated: string[] = [];
    for (const input of inputs.sources) {
      const source = input.get(FeedSourceBlueprint.dataRefs.source);
      if (sources.has(source.id)) repeated.push(source.id);
      else sources.set(source.id, source);
    }
    return originalFactory(defineParams =>
      defineParams({
        api: feedApiRef,
        deps: { errorApi: errorApiRef },
        factory: ({ errorApi }) => {
          // Hidden errors reach the console, not the person using the portal.
          // A setup mistake, so the person integrating must see it. Posting
          // later keeps this factory free of updates while React renders.
          for (const id of repeated)
            Promise.resolve().then(() =>
              errorApi.post(
                new Error(`Feed source "${id}" is registered twice.`),
              ),
            );
          return { sources: [...sources.values()] };
        },
      }),
    );
  },
});

const pipelinesSource = FeedSourceBlueprint.makeWithOverrides({
  name: 'pipelines',
  configSchema: {
    branches: z.array(z.string().min(1)).default(['main', 'master']),
  },
  factory: (originalFactory, { config }) =>
    originalFactory({
      source: {
        id: 'pipelines',
        title: 'Pipelines',
        async load({ apis, signal }) {
          const { runs, demo } = await need(apis, pipelinesApiRef).listRuns({
            signal,
          });
          return { items: pipelineItems(runs, config.branches), demo };
        },
      },
    }),
});

const catalogSource = FeedSourceBlueprint.make({
  name: 'catalog',
  params: {
    source: {
      id: 'catalog',
      title: 'Software catalog',
      async load({ apis, ownedEntityRefs }) {
        if (!ownedEntityRefs.length) return { items: [] };
        const { items } = await need(apis, catalogApiRef).getEntitiesByRefs({
          entityRefs: [...ownedEntityRefs],
          fields: [
            'kind',
            'metadata.name',
            'metadata.namespace',
            'metadata.annotations',
            'status',
          ],
        });
        return { items: catalogItems(items.flatMap(entity => entity ?? [])) };
      },
    },
  },
});

const announcementsSource = FeedSourceBlueprint.makeWithOverrides({
  name: 'announcements',
  configSchema: { items: announcementSchema.default([]) },
  factory: (originalFactory, { config }) =>
    originalFactory({
      source: {
        id: 'announcements',
        title: 'Announcements',
        load: async () => ({
          items: announcementItems(config.items, Date.now()),
        }),
      },
    }),
});

export const feedExtensions = [
  feedApi,
  pipelinesSource,
  catalogSource,
  announcementsSource,
];
