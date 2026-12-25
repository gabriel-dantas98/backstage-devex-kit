import { z } from 'zod/v4';
import type { FeedItem } from '@devex-kit/backstage-plugin-ui-kit-react';

const date = z.iso.datetime({ offset: true });

export const announcementSchema = z.array(
  z.object({
    title: z.string().min(1),
    href: z.string().min(1),
    publishedAt: date,
    expiresAt: date.optional(),
  }),
);

export type Announcement = z.infer<typeof announcementSchema>[number];

export function announcementItems(
  announcements: readonly Announcement[],
  now: number,
): FeedItem[] {
  return announcements
    .filter(
      ({ publishedAt, expiresAt }) =>
        Date.parse(publishedAt) <= now &&
        (!expiresAt || Date.parse(expiresAt) > now),
    )
    .map(({ title, href, publishedAt }) => ({
      id: JSON.stringify([publishedAt, title]),
      title,
      audience: { type: 'everyone' },
      tone: 'info',
      occurredAt: publishedAt,
      action: { label: 'Read more', href },
    }));
}
