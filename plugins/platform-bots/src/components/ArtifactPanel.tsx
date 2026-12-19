import { ButtonIcon, Text } from '@backstage/ui';
import type {
  ArtifactKind,
  ChatArtifact,
} from '@devex-kit/backstage-plugin-platform-bots-common';
import {
  Chart,
  MarkdownView,
  MediaView,
} from '@devex-kit/backstage-plugin-ui-kit-react';
import { IconClose } from './icons';
import { resolveMediaUrl } from './parts/media-url';
import { useDrawerFocus } from './useDrawerFocus';

const ArtifactBody = ({
  artifact,
  mediaBase,
}: {
  artifact: ChatArtifact;
  mediaBase: string;
}) => {
  const kind: ArtifactKind = artifact.kind;
  switch (kind) {
    case 'chart': {
      const chart = artifact.chart;
      if (!chart) return <p>Gráfico indisponível.</p>;
      return (
        <Chart
          kind={chart.kind}
          summary={chart.summary}
          series={[{ key: 'value', label: artifact.title }]}
          points={chart.rows.map(({ label, value }) => ({
            label,
            values: { value },
          }))}
        />
      );
    }
    case 'markdown':
      return <MarkdownView markdown={artifact.body} />;
    case 'code':
      return (
        <pre className="pb-code">
          <code>{artifact.body}</code>
        </pre>
      );
    case 'image':
    case 'video': {
      const src = resolveMediaUrl(artifact.body, mediaBase);
      if (!src) {
        return (
          <p className="pb-part-fallback" role="note">
            {artifact.alt ?? artifact.title}
          </p>
        );
      }
      return (
        <MediaView
          src={src}
          mediaType={
            artifact.mediaType ?? (kind === 'video' ? 'video/mp4' : 'image/png')
          }
          alt={artifact.alt ?? artifact.title}
        />
      );
    }
    default: {
      const exhaustive: never = kind;
      return exhaustive;
    }
  }
};

export const ArtifactPanel = ({
  artifact,
  mediaBase = '',
  onClose,
}: {
  artifact: ChatArtifact;
  mediaBase?: string;
  onClose: () => void;
}) => {
  const panelRef = useDrawerFocus(onClose);
  return (
    <aside
      ref={panelRef}
      className="pb-drawer"
      data-testid="artifact-panel"
      aria-label={artifact.title}
      tabIndex={-1}
    >
      <header className="pb-drawer-head">
        <div>
          <Text as="h2" variant="title-small" weight="bold">
            {artifact.title}
          </Text>
          <Text as="p" variant="body-x-small" color="secondary">
            {artifact.kind === 'code'
              ? artifact.language ?? 'código'
              : 'Pré-visualização'}
          </Text>
        </div>
        <ButtonIcon
          variant="tertiary"
          icon={<IconClose />}
          aria-label="Fechar"
          onPress={onClose}
        />
      </header>
      <div className="pb-drawer-body">
        <ArtifactBody artifact={artifact} mediaBase={mediaBase} />
      </div>
    </aside>
  );
};
