import {
  createApiRef,
  createExtensionBlueprint,
  createExtensionDataRef,
  type ApiHolder,
} from '@backstage/frontend-plugin-api';
import type { FeedItem } from '../blocks/feed/sections';

export interface FeedContext {
  /** Aborted when the page closes, the source times out or the feed reloads. */
  signal: AbortSignal;
  apis: ApiHolder;
  /** Components owned by the signed-in user's teams. */
  ownedEntityRefs: readonly string[];
  /** Starred components when loading began. Later changes only move items. */
  starredEntityRefs: readonly string[];
}

export interface FeedResult {
  items: FeedItem[];
  /** Set only by sample sources. Items then show "Demo data". */
  demo?: boolean;
}

export interface FeedSource {
  id: string;
  title: string;
  load(context: FeedContext): Promise<FeedResult>;
}

export interface FeedApi {
  sources: readonly FeedSource[];
}

export const feedApiRef = createApiRef<FeedApi>().with({
  id: 'plugin.ui-kit.feed',
  pluginId: 'ui-kit',
});

const feedSourceDataRef = createExtensionDataRef<FeedSource>().with({
  id: 'ui-kit.feed-source',
});

/** Adds a source to the feed on Developer home. */
export const FeedSourceBlueprint = createExtensionBlueprint({
  kind: 'feed-source',
  attachTo: { id: 'api:ui-kit/feed', input: 'sources' },
  output: [feedSourceDataRef],
  dataRefs: { source: feedSourceDataRef },
  *factory(params: { source: FeedSource }) {
    yield feedSourceDataRef(params.source);
  },
});
