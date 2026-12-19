import { TurnDetails } from './TurnDetails';
import { useEffect, useRef, useState } from 'react';
import type { KeyboardEvent as ReactKeyboardEvent } from 'react';
import { ButtonIcon, Text } from '@backstage/ui';
import {
  REACTION_EMOJIS,
  type ChatArtifact,
  type ChatAttachmentInput,
  type ChatMessage,
  type MessageAuthor,
  type PlatformBot,
  type ReactionEmoji,
  type UiActionInput,
} from '@devex-kit/backstage-plugin-platform-bots-common';
import { ActivityList } from './ActivityList';
import { BotAvatar, botAvatarState } from './BotAvatar';
import { IconArrowUp, IconChevron, IconFile, IconPlus } from './icons';
import { MessageParts } from './parts/MessageParts';

const welcome = {
  discovery:
    'Agente descoberto no cluster. Conversa indisponível sem o servidor AG-UI.',
  'ag-ui': 'Cada envio inicia uma execução independente.',
};
const MessageBody = ({
  message,
  streaming,
  mediaBase,
  onOpenArtifact,
  onSend,
}: {
  message: ChatMessage;
  streaming: boolean;
  mediaBase: string;
  onOpenArtifact: (artifact: ChatArtifact) => void;
  onSend: (
    text: string,
    attachments: ChatAttachmentInput[],
    action?: UiActionInput,
  ) => Promise<void>;
}) => {
  if (message.author === 'bot') {
    return (
      <MessageParts
        message={message}
        streaming={streaming}
        mediaBase={mediaBase}
        onOpenArtifact={onOpenArtifact}
        onAction={(action, label) => {
          void onSend(label, [], action);
        }}
      />
    );
  }
  if (!message.text) return null;
  return <p className="pb-message-text">{message.text}</p>;
};

const messageClass = (author: MessageAuthor): string => {
  switch (author) {
    case 'user':
      return 'pb-message pb-message-user';
    case 'bot':
      return 'pb-message pb-message-bot';
    default: {
      const exhaustive: never = author;
      return exhaustive;
    }
  }
};

export const ChatThread = ({
  bot,
  messages,
  showMetrics = true,
  onMetricsChange,
  streamingMessageId,
  initialText,
  onDraftChange,
  pending = false,
  notice,
  loading = false,
  infoOpen = false,
  mediaBase = '',
  onSend,
  onReact,
  onOpenArtifact,
  onOpenInfo,
}: {
  bot: PlatformBot;
  messages: ChatMessage[];
  showMetrics?: boolean;
  onMetricsChange?: (next: boolean) => void;
  streamingMessageId?: string;
  initialText?: string;
  onDraftChange?: (text: string) => void;
  pending?: boolean;
  notice?: string;
  loading?: boolean;
  infoOpen?: boolean;
  mediaBase?: string;
  onSend: (
    text: string,
    attachments: ChatAttachmentInput[],
    action?: UiActionInput,
  ) => Promise<void>;
  onReact: (messageId: string, emoji: ReactionEmoji) => void;
  onOpenArtifact: (artifact: ChatArtifact) => void;
  onOpenInfo: () => void;
}) => {
  const [draft, setDraft] = useState(initialText ?? '');
  const [files, setFiles] = useState<
    Array<ChatAttachmentInput & { id: string }>
  >([]);
  const draftSeq = useRef(0);
  const fileRef = useRef<HTMLInputElement>(null);
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const node = endRef.current;
    if (!node || typeof node.scrollIntoView !== 'function') return;
    try {
      node.scrollIntoView({ block: 'end' });
    } catch {
      // jsdom does not implement scrolling.
    }
  }, [messages, streamingMessageId, loading]);

  const avatarState = botAvatarState({
    pending,
    streaming: Boolean(streamingMessageId),
  });

  const submit = async () => {
    const text = draft.trim();
    if (pending || (!text && files.length === 0)) return;
    try {
      await onSend(
        text,
        files.map(({ name, mediaType }) => ({ name, mediaType })),
      );
      setDraft('');
      setFiles([]);
    } catch {
      // The workspace surfaces the error and keeps the draft.
    }
  };

  const addFiles = (list: FileList | null) => {
    const picked = Array.from(list ?? []);
    if (picked.length === 0) return;
    setFiles(current =>
      [
        ...current,
        ...picked.map(file => ({
          id: `draft-${(draftSeq.current += 1)}`,
          name: file.name,
          mediaType: file.type || 'application/octet-stream',
        })),
      ].slice(0, 4),
    );
  };

  return (
    <section
      className="pb-chat"
      data-testid="chat-thread"
      aria-label={`Conversa com ${bot.name}`}
    >
      <header className="pb-chat-head">
        <BotAvatar
          name={bot.name}
          botId={bot.id}
          preset={bot.avatarPreset}
          status={bot.status}
          state={avatarState}
          busy={avatarState !== 'idle'}
          size="medium"
        />
        <div className="pb-chat-id">
          <button
            type="button"
            className="pb-title"
            data-testid="open-bot-info"
            aria-expanded={infoOpen}
            onClick={onOpenInfo}
          >
            <Text as="span" variant="title-small" weight="bold">
              {bot.name}
            </Text>
            <IconChevron />
          </button>
          <Text as="p" variant="body-small" color="secondary">
            {bot.role}
          </Text>
        </div>
        {onMetricsChange &&
          (bot.runtime === 'ag-ui' || messages.some(m => m.metrics)) && (
            <button
              className="pb-metrics-toggle"
              type="button"
              aria-pressed={showMetrics}
              onClick={() => onMetricsChange(!showMetrics)}
            >
              Métricas
            </button>
          )}
      </header>
      <div
        className="pb-log"
        data-testid="chat-log"
        aria-label="Histórico da conversa"
        role="log"
        aria-live="polite"
        aria-relevant="additions"
      >
        {loading ? (
          <Text as="p" variant="body-small" color="secondary">
            Carregando a conversa…
          </Text>
        ) : null}
        {!loading && messages.length === 0 ? (
          <div className="pb-empty">
            <BotAvatar
              name={bot.name}
              botId={bot.id}
              preset={bot.avatarPreset}
              status={bot.status}
              state={avatarState}
              busy={avatarState !== 'idle'}
              size="medium"
            />
            <Text as="h2" variant="title-small" weight="bold">
              {bot.runtime === 'discovery'
                ? bot.name
                : `Pronto para falar com ${bot.name}`}
            </Text>
            <Text as="p" variant="body-medium" color="secondary">
              {bot.runtime
                ? welcome[bot.runtime]
                : 'Manda uma tarefa. A atividade volta em linguagem clara, com detalhes se você quiser olhar por baixo.'}
            </Text>
          </div>
        ) : null}
        {!loading && messages.length > 0
          ? messages.map(message => (
              <article
                key={message.id}
                className={messageClass(message.author)}
              >
                {message.author === 'bot' ? (
                  <ActivityList events={message.activity} />
                ) : null}
                {message.attachments.length > 0 ? (
                  <ul className="pb-files">
                    {message.attachments.map(file => (
                      <li key={file.id}>{file.name}</li>
                    ))}
                  </ul>
                ) : null}
                <MessageBody
                  message={message}
                  streaming={message.id === streamingMessageId}
                  mediaBase={mediaBase}
                  onOpenArtifact={onOpenArtifact}
                  onSend={onSend}
                />
                {message.metrics && showMetrics && (
                  <TurnDetails metrics={message.metrics} />
                )}
                {message.artifacts.length > 0 ? (
                  <div className="pb-artifacts">
                    {message.artifacts.map(artifact => (
                      <button
                        key={artifact.id}
                        type="button"
                        className="pb-artifact"
                        onClick={() => onOpenArtifact(artifact)}
                      >
                        <IconFile />
                        <span>{artifact.title}</span>
                      </button>
                    ))}
                  </div>
                ) : null}
                {message.author === 'bot' && !bot.runtime ? (
                  <div
                    className="pb-reacts"
                    data-used={
                      message.reactions.some(reaction => reaction.count > 0)
                        ? 'true'
                        : 'false'
                    }
                  >
                    {REACTION_EMOJIS.map(emoji => {
                      const reaction = message.reactions.find(
                        item => item.emoji === emoji,
                      );
                      return (
                        <button
                          key={emoji}
                          type="button"
                          className="pb-react"
                          data-count={
                            reaction && reaction.count > 0 ? 'true' : 'false'
                          }
                          aria-pressed={reaction?.reactedByMe ?? false}
                          aria-label={
                            reaction && reaction.count > 0
                              ? `Reagir com ${emoji}, ${reaction.count}`
                              : `Reagir com ${emoji}`
                          }
                          onClick={() => onReact(message.id, emoji)}
                        >
                          <span aria-hidden="true">{emoji}</span>
                          {reaction && reaction.count > 0 ? (
                            <span>{reaction.count}</span>
                          ) : null}
                        </button>
                      );
                    })}
                  </div>
                ) : null}
              </article>
            ))
          : null}
        <div ref={endRef} />
      </div>
      {bot.runtime === 'discovery' ? (
        <div className="pb-composer">
          {notice && <p role="alert">{notice}</p>}
          Somente leitura
        </div>
      ) : (
        <form
          className="pb-composer"
          onSubmit={event => {
            event.preventDefault();
            void submit();
          }}
        >
          {notice ? (
            <Text as="p" variant="body-small" color="danger">
              {notice}
            </Text>
          ) : null}
          {files.length > 0 ? (
            <ul className="pb-draft-files">
              {files.map(file => (
                <li key={file.id}>
                  <span>{file.name}</span>
                  <button
                    type="button"
                    aria-label={`Remover ${file.name}`}
                    onClick={() =>
                      setFiles(current =>
                        current.filter(item => item.id !== file.id),
                      )
                    }
                  >
                    ×
                  </button>
                </li>
              ))}
            </ul>
          ) : null}
          {initialText && draft && (
            <Text as="p" variant="body-small" color="secondary">
              Revise o pedido antes de enviar.
            </Text>
          )}
          <div className="pb-composer-box">
            {!bot.runtime && (
              <ButtonIcon
                variant="tertiary"
                icon={<IconPlus />}
                aria-label="Anexar arquivo"
                isDisabled={files.length >= 4 || pending}
                onPress={() => fileRef.current?.click()}
              />
            )}
            <textarea
              aria-label="Mensagem"
              placeholder={`Mensagem para ${bot.name}…`}
              rows={Math.min(6, Math.max(1, draft.split('\n').length))}
              value={draft}
              maxLength={4000}
              disabled={pending}
              onChange={event => {
                setDraft(event.target.value);
                onDraftChange?.(event.target.value);
              }}
              onKeyDown={(event: ReactKeyboardEvent<HTMLTextAreaElement>) => {
                if (
                  event.key === 'Enter' &&
                  !event.shiftKey &&
                  !event.nativeEvent.isComposing
                ) {
                  event.preventDefault();
                  void submit();
                }
              }}
            />
            <ButtonIcon
              variant="primary"
              icon={<IconArrowUp />}
              aria-label="Enviar"
              type="submit"
              isDisabled={pending || (!draft.trim() && files.length === 0)}
            />
            <input
              ref={fileRef}
              type="file"
              hidden
              multiple
              accept="image/*,.pdf,.txt,.md,.json,.yaml,.yml,.csv"
              onChange={event => {
                addFiles(event.target.files);
                event.target.value = '';
              }}
            />
          </div>
          <Text as="p" variant="body-x-small" color="secondary">
            Enter envia · Shift+Enter quebra a linha
          </Text>
        </form>
      )}
    </section>
  );
};
