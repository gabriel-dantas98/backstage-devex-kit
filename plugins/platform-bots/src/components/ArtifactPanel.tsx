import { ButtonIcon, Text } from '@backstage/ui';
import type {
  ArtifactKind,
  ChatArtifact,
} from '@devex-kit/backstage-plugin-platform-bots-common';
import { IconClose } from './icons';
import { useDrawerFocus } from './useDrawerFocus';

const MarkdownView = ({ body }: { body: string }) => (
  <div className="pb-md">
    {body.split(/\n{2,}/).map((block, index) => {
      const key = `${index}-${block.slice(0, 16)}`;
      if (block.startsWith('# ')) {
        return (
          <Text key={key} as="h3" variant="title-small" weight="bold">
            {block.slice(2)}
          </Text>
        );
      }
      return (
        <Text key={key} as="p" variant="body-medium" className="pb-md-copy">
          {block}
        </Text>
      );
    })}
  </div>
);

const ArtifactBody = ({ artifact }: { artifact: ChatArtifact }) => {
  const kind: ArtifactKind = artifact.kind;
  switch (kind) {
    case 'markdown':
      return <MarkdownView body={artifact.body} />;
    case 'code':
      return (
        <pre className="pb-code">
          <code>{artifact.body}</code>
        </pre>
      );
    default: {
      const exhaustive: never = kind;
      return exhaustive;
    }
  }
};

export const ArtifactPanel = ({
  artifact,
  onClose,
}: {
  artifact: ChatArtifact;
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
        <ArtifactBody artifact={artifact} />
      </div>
    </aside>
  );
};
