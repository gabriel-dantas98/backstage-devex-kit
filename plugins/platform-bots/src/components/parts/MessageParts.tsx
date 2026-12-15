import { Component, type ReactNode } from 'react';
import {
  DEVEX_ALT_KEY,
  DEVEX_ARTIFACT_KEY,
  DEVEX_CAPTIONS_KEY,
  DEVEX_CAPTIONS_LABEL_KEY,
  DEVEX_CAPTIONS_LANG_KEY,
  classifyPart,
  partMetadataString,
  type A2APart,
  type ChatArtifact,
  type ChatMessage,
  type UiActionInput,
} from '@devex-kit/backstage-plugin-platform-bots-common';
import {
  GenerativeUi,
  MarkdownView,
  MediaView,
  type UiAction,
} from '@devex-kit/backstage-plugin-ui-kit-react';
import { useRevealedText } from '../useRevealedText';
import { fileSrc } from './media-url';

class PartBoundary extends Component<
  { children: ReactNode },
  { failed: boolean }
> {
  static getDerivedStateFromError(): { failed: boolean } {
    return { failed: true };
  }

  state = { failed: false };

  render() {
    if (this.state.failed) {
      return (
        <p className="pb-part-fallback" role="note">
          Esta parte não pôde ser exibida.
        </p>
      );
    }
    return this.props.children;
  }
}

const isUiSpec = (data: unknown): boolean => {
  if (typeof data !== 'object' || data === null || Array.isArray(data)) {
    return false;
  }
  const record = data as { type?: unknown; version?: unknown };
  return record.type === 'ui' && record.version === 1;
};

const executableCode = (data: unknown): string | undefined => {
  if (typeof data !== 'object' || data === null) return undefined;
  const code = (data as { code?: unknown }).code;
  return typeof code === 'string' && code.length > 0 ? code : undefined;
};

const toolName = (data: unknown): string => {
  if (typeof data !== 'object' || data === null) return 'tool';
  const name = (data as { name?: unknown }).name;
  return typeof name === 'string' && name ? name : 'tool';
};

const TextPart = ({
  text,
  streaming,
}: {
  text: string;
  streaming: boolean;
}) => {
  const shown = useRevealedText(text, streaming);
  const caret = streaming && shown.length < text.length;
  return (
    <div data-testid="part-text">
      <MarkdownView markdown={shown} />
      {caret ? <span className="pb-caret" aria-hidden="true" /> : null}
    </div>
  );
};

const OnePart = ({
  part,
  streaming,
  mediaBase,
  artifacts,
  onOpenArtifact,
  onAction,
}: {
  part: A2APart;
  streaming: boolean;
  mediaBase: string;
  artifacts: ChatArtifact[];
  onOpenArtifact: (artifact: ChatArtifact) => void;
  onAction?: (action: UiActionInput, label: string) => void;
}) => {
  const classified = classifyPart(part);
  switch (classified.content) {
    case 'empty':
      return null;
    case 'text':
      if (classified.thought) {
        return (
          <details className="pb-thought">
            <summary>Raciocínio</summary>
            <MarkdownView markdown={classified.text} />
          </details>
        );
      }
      return <TextPart text={classified.text} streaming={streaming} />;
    case 'file': {
      const alt =
        partMetadataString(part, DEVEX_ALT_KEY) ||
        classified.filename ||
        'Mídia';
      const artifactId = partMetadataString(part, DEVEX_ARTIFACT_KEY);
      const linked =
        artifacts.find(item => item.id === artifactId) ??
        artifacts.find(item => item.title === classified.filename);
      const storedUrl =
        classified.url ??
        (linked && (linked.kind === 'image' || linked.kind === 'video')
          ? linked.body
          : undefined);
      const src = fileSrc(
        classified.source === 'artifact' ? 'url' : classified.source,
        storedUrl,
        classified.raw,
        classified.mediaType,
        mediaBase,
      );
      const open = () => {
        if (linked) {
          onOpenArtifact(linked);
          return;
        }
        if (!storedUrl) return;
        const video = classified.mediaType.startsWith('video/');
        onOpenArtifact({
          id: `inline-${classified.filename ?? alt}`,
          title: classified.filename ?? alt,
          kind: video ? 'video' : 'image',
          body: storedUrl,
          mediaType: classified.mediaType,
          alt,
        });
      };
      if (!src) {
        return (
          <p className="pb-part-fallback" role="note">
            {alt}
          </p>
        );
      }
      const captionsUrl = partMetadataString(part, DEVEX_CAPTIONS_KEY);
      const captions = captionsUrl
        ? {
            src:
              fileSrc('url', captionsUrl, undefined, 'text/vtt', mediaBase) ??
              '',
            srcLang: partMetadataString(part, DEVEX_CAPTIONS_LANG_KEY) ?? 'pt',
            label:
              partMetadataString(part, DEVEX_CAPTIONS_LABEL_KEY) ?? 'Legendas',
          }
        : undefined;
      return (
        <div data-testid="part-file">
          <MediaView
            src={src}
            mediaType={classified.mediaType}
            alt={alt}
            captions={captions?.src ? captions : undefined}
            openLabel="Abrir"
            onOpen={open}
          />
        </div>
      );
    }
    case 'data': {
      if (classified.partType === 'executable_code') {
        const code = executableCode(classified.data);
        return (
          <div data-testid="part-executable-code">
            <p className="pb-tool-part">executable_code</p>
            {code ? (
              <pre>
                <code>{code}</code>
              </pre>
            ) : null}
          </div>
        );
      }
      if (
        classified.partType === 'function_call' ||
        classified.partType === 'function_response' ||
        classified.partType === 'code_execution_result'
      ) {
        return (
          <p className="pb-tool-part" data-testid="part-function-call">
            {classified.partType === 'function_call'
              ? 'Chamou'
              : classified.partType}{' '}
            {toolName(classified.data)}
          </p>
        );
      }
      if (isUiSpec(classified.data)) {
        return (
          <div data-testid="part-data">
            <GenerativeUi
              spec={classified.data}
              onAction={(action: UiAction, label: string) =>
                onAction?.(
                  { type: action.type, payload: action.payload },
                  label,
                )
              }
            />
          </div>
        );
      }
      return (
        <p className="pb-part-fallback" role="note" data-testid="part-data">
          Parte de dados desconhecida
        </p>
      );
    }
    default: {
      const exhaustive: never = classified;
      return exhaustive;
    }
  }
};

export const MessageParts = ({
  message,
  streaming,
  mediaBase,
  onOpenArtifact,
  onAction,
}: {
  message: ChatMessage;
  streaming: boolean;
  mediaBase: string;
  onOpenArtifact: (artifact: ChatArtifact) => void;
  onAction?: (action: UiActionInput, label: string) => void;
}) => {
  let parts: A2APart[] = [];
  if (message.parts && message.parts.length > 0) parts = message.parts;
  else if (message.text) parts = [{ text: message.text }];
  if (parts.length === 0) return null;
  return (
    <div className="pb-parts">
      {parts.map((part, index) => (
        <PartBoundary key={`${message.id}-${index}`}>
          <OnePart
            part={part}
            streaming={streaming && typeof part.text === 'string'}
            mediaBase={mediaBase}
            artifacts={message.artifacts}
            onOpenArtifact={onOpenArtifact}
            onAction={onAction}
          />
        </PartBoundary>
      ))}
    </div>
  );
};
