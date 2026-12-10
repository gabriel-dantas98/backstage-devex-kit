import { useEffect, useState } from 'react';
import { discoveryApiRef, useApi } from '@backstage/frontend-plugin-api';
import { Flex, Text } from '@backstage/ui';
import { Chart } from '../chart/chart';
import { DataTable } from '../data-table/data-table';
import { GenerativeUi } from '../generative-ui/registry';
import { MarkdownView } from '../markdown/markdown-view';
import { MediaView } from '../media/media-view';
import { Stat } from '../stat/stat';
import { showcaseCard, showcaseSpec } from './example';

const markdown = [
  '**Promote plan**',
  '',
  '| Check | State |',
  '| --- | --- |',
  '| Pipeline | green |',
  '',
  '- [x] Build 1842',
  '- [ ] Owner',
  '',
  '```yaml',
  'service: payments-api',
  '```',
  '',
  'See [payments-api](https://example.com/payments-api).',
].join('\n');

export const RichShowcase = ({
  gifSrc,
  videoSrc,
  captionsSrc,
}: {
  gifSrc?: string;
  videoSrc?: string;
  captionsSrc?: string;
}) => (
  <Flex direction="column" gap="6" style={{ padding: 24, maxWidth: 880 }}>
    <section>
      <Text as="h2" variant="title-small" weight="bold">
        Markdown
      </Text>
      <MarkdownView markdown={markdown} />
    </section>
    <section>
      <Text as="h2" variant="title-small" weight="bold">
        Stat
      </Text>
      <Stat label="Build" value="1842" hint="payments-api" tone="info" />
    </section>
    <section>
      <Text as="h2" variant="title-small" weight="bold">
        Data table
      </Text>
      <DataTable
        caption="Services"
        columns={['Service', 'Status', 'Owner']}
        rows={[['payments-api', 'ready', 'team-payments']]}
      />
    </section>
    <section>
      <Text as="h2" variant="title-small" weight="bold">
        Chart
      </Text>
      <Chart
        kind="line"
        title="Daily cost"
        summary="payments-api cost this week, peak on Thursday."
        series={[{ key: 'usd', label: 'USD' }]}
        points={[
          { label: 'Mon', values: { usd: 120 } },
          { label: 'Thu', values: { usd: 180 } },
        ]}
      />
    </section>
    <section>
      <Text as="h2" variant="title-small" weight="bold">
        Media
      </Text>
      {gifSrc && videoSrc ? (
        <Flex direction="column" gap="3">
          <MediaView src={gifSrc} mediaType="image/gif" alt="Rollout GIF" />
          <MediaView
            src={videoSrc}
            mediaType="video/mp4"
            alt="Rollout video"
            captions={
              captionsSrc
                ? { src: captionsSrc, srcLang: 'pt', label: 'Português' }
                : undefined
            }
          />
        </Flex>
      ) : (
        <Text as="p" variant="body-small" color="secondary">
          GIF and MP4 fixtures are served by the platform-bots backend at
          /api/platform-bots/media.
        </Text>
      )}
    </section>
    <section>
      <Text as="h2" variant="title-small" weight="bold">
        Dashboard
      </Text>
      <GenerativeUi spec={showcaseSpec} />
    </section>
    <section>
      <Text as="h2" variant="title-small" weight="bold">
        Generated card
      </Text>
      <GenerativeUi spec={showcaseCard} />
    </section>
  </Flex>
);

/** Dev page. Media comes from the local platform-bots fixtures, never a CDN. */
export const RichShowcasePage = () => {
  const discovery = useApi(discoveryApiRef);
  const [media, setMedia] = useState<{
    gif?: string;
    video?: string;
    captions?: string;
  }>({});
  useEffect(() => {
    let cancelled = false;
    discovery
      .getBaseUrl('platform-bots')
      .then(base => {
        if (cancelled) return;
        const root = base.replace(/\/$/, '');
        setMedia({
          gif: `${root}/media/rollout.gif`,
          video: `${root}/media/rollout.mp4`,
          captions: `${root}/media/rollout.vtt`,
        });
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, [discovery]);
  return (
    <RichShowcase
      gifSrc={media.gif}
      videoSrc={media.video}
      captionsSrc={media.captions}
    />
  );
};
