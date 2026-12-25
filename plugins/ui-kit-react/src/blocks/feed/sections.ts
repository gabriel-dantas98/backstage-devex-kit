import { sanitizeHref } from '../markdown/sanitize-href';

export type FeedAudience =
  | { type: 'user'; reason: string }
  | { type: 'entity'; entityRef: string }
  | { type: 'everyone' };

export type FeedTone = 'neutral' | 'info' | 'warning' | 'danger' | 'success';

export interface FeedItem {
  /** Unique within the source. */
  id: string;
  title: string;
  audience: FeedAudience;
  /** Asks the owning team to act. Only applies to the "entity" audience. */
  needsAction?: boolean;
  tone?: FeedTone;
  /** ISO 8601. Omit it when the source does not know when this happened. */
  occurredAt?: string;
  action: { label: string; href: string };
}

export interface FeedEntry {
  sourceId: string;
  sourceTitle: string;
  demo?: boolean;
  item: FeedItem;
}

export interface FeedRow {
  key: string;
  title: string;
  reason: string;
  source: string;
  demo: boolean;
  tone: FeedTone;
  occurredAt?: string;
  /** The component this row is about, in its normalized form. */
  entityRef?: string;
  action?: { label: string; href: string; external: boolean };
}

export interface FeedSections {
  needsYou: FeedRow[];
  yourServices: FeedRow[];
  engineering: FeedRow[];
}

/** Lower-case `kind:namespace/name`. Short refs are read as components. */
export function normalizeEntityRef(ref: string): string {
  const match = /^(?:([^:/]+):)?(?:([^:/]+)\/)?([^:/]+)$/.exec(ref.trim());
  if (!match) return ref.trim().toLowerCase();
  const [, kind = 'component', namespace = 'default', name] = match;
  return `${kind}:${namespace}/${name}`.toLowerCase();
}

const shortName = (ref: string) =>
  ref.replace(/^[^:]+:/, '').replace(/^default\//, '');

const BASE = 'http://portal.invalid';

/** An http(s) or mailto URL, or a path inside the portal. */
export function feedHref(
  href: string,
): { href: string; external: boolean } | undefined {
  const absolute = sanitizeHref(href);
  if (absolute) return { href: absolute, external: true };
  if (typeof href !== 'string' || !href.startsWith('/')) return undefined;
  try {
    // Resolving also catches `//host`, `/\host` and `/.//host`.
    const url = new URL(href, BASE);
    if (url.origin !== BASE || url.pathname.startsWith('//')) return undefined;
    return { href: url.pathname + url.search + url.hash, external: false };
  } catch {
    return undefined;
  }
}

const timeOf = (row: FeedRow) =>
  row.occurredAt ? Date.parse(row.occurredAt) : -Infinity;

const newestFirst = (a: FeedRow, b: FeedRow) => {
  const left = timeOf(a);
  const right = timeOf(b);
  return left === right ? 0 : right - left;
};

export function feedSections(
  entries: readonly FeedEntry[],
  viewer: {
    ownedEntityRefs: readonly string[];
    starredEntityRefs: readonly string[];
  },
): FeedSections {
  const owned = new Set(viewer.ownedEntityRefs.map(normalizeEntityRef));
  const starred = new Set(viewer.starredEntityRefs.map(normalizeEntityRef));
  const sections: FeedSections = {
    needsYou: [],
    yourServices: [],
    engineering: [],
  };
  const seen = new Set<string>();

  for (const { sourceId, sourceTitle, demo = false, item } of entries) {
    const key = JSON.stringify([sourceId, item.id]);
    if (seen.has(key)) continue;
    seen.add(key);

    const { audience } = item;
    const link = feedHref(item.action.href);
    const row: FeedRow = {
      key,
      title: item.title,
      reason: 'For all of engineering',
      source: sourceTitle,
      demo,
      tone: item.tone ?? 'neutral',
      occurredAt: Number.isNaN(Date.parse(item.occurredAt ?? ''))
        ? undefined
        : item.occurredAt,
      action: link && { label: item.action.label, ...link },
    };

    if (audience.type === 'everyone') {
      sections.engineering.push(row);
    } else if (audience.type === 'user') {
      sections.needsYou.push({ ...row, reason: audience.reason });
    } else {
      const entityRef = normalizeEntityRef(audience.entityRef);
      const name = shortName(entityRef);
      if (owned.has(entityRef)) {
        sections[item.needsAction ? 'needsYou' : 'yourServices'].push({
          ...row,
          entityRef,
          reason: `Your team owns ${name}`,
        });
      } else if (starred.has(entityRef)) {
        sections.yourServices.push({
          ...row,
          entityRef,
          reason: `You starred ${name}`,
        });
      }
    }
  }

  sections.needsYou.sort(newestFirst);
  sections.yourServices.sort(newestFirst);
  sections.engineering.sort(newestFirst);
  return sections;
}
