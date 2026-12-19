import { useCallback, useEffect, useRef, useState } from 'react';
import { Button, Skeleton, Text } from '@backstage/ui';
import type {
  BotConnection,
  BotGroup,
  BotDraft,
  BotMemory,
  BotRoutine,
  ChatArtifact,
  ChatAttachmentInput,
  ChatMessage,
  CreateBotInput,
  KagentClusterStatus,
  PlatformBot,
  UiActionInput,
  ReactionEmoji,
} from '@devex-kit/backstage-plugin-platform-bots-common';
import type { PlatformBotsApi } from '../api/PlatformBotsClient';
import { ArtifactPanel } from './ArtifactPanel';
import { botAvatarState } from './BotAvatar';
import { kagentClusterLabel } from './kagentClusterLabel';
import { BotInfoPanel } from './BotInfoPanel';
import { BotSidebar } from './BotSidebar';
import { ChatThread } from './ChatThread';
import { CreateBotDialog } from './CreateBotDialog';
import './platform-bots.css';

type Panel =
  | { type: 'none' }
  | { type: 'info' }
  | { type: 'artifact'; artifact: ChatArtifact };

const messageOf = (error: unknown): string =>
  error instanceof Error ? error.message : String(error);

const mergeMessages = (base: ChatMessage[], extra: ChatMessage[]) => {
  const seen = new Set(base.map(message => message.id));
  return [...base, ...extra.filter(message => !seen.has(message.id))];
};

export const BotsWorkspace = ({
  client,
  kagent: initialCluster,
  showMetrics,
  onMetricsChange,
  initialDraft,
}: {
  client: PlatformBotsApi;
  kagent?: KagentClusterStatus;
  showMetrics?: boolean;
  onMetricsChange?: (next: boolean) => void;
  initialDraft?: BotDraft;
}) => {
  const [kagent, setCluster] = useState(initialCluster);
  const [showBots, setShowBots] = useState(false);
  const [draft, setDraft] = useState(initialDraft);

  const [reloadKey, setReloadKey] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string>();
  const [bots, setBots] = useState<PlatformBot[]>([]);
  const [groups, setGroups] = useState<BotGroup[]>([]);
  const [selectedId, setSelectedId] = useState<string>();
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [threadLoading, setThreadLoading] = useState(false);
  const [panel, setPanel] = useState<Panel>({ type: 'none' });
  const [notice, setNotice] = useState<string>();
  const [pendingSend, setPendingSend] = useState(false);
  const [streamingId, setStreamingId] = useState<string>();
  const [memories, setMemories] = useState<BotMemory[]>([]);
  const [routines, setRoutines] = useState<BotRoutine[]>([]);
  const [connections, setConnections] = useState<BotConnection[]>([]);
  const [memoryQuery, setMemoryQuery] = useState('');
  const [infoLoading, setInfoLoading] = useState(false);
  const [infoError, setInfoError] = useState<string>();
  const [createOpen, setCreateOpen] = useState(false);
  const [createPending, setCreatePending] = useState(false);
  const [createError, setCreateError] = useState<string>();
  const [mediaBase, setMediaBase] = useState('');
  const ticket = useRef(0);
  const selectedIdRef = useRef(selectedId);
  selectedIdRef.current = selectedId;
  const threads = useRef(new Map<string, ChatMessage[]>());
  const pendingByBot = useRef(new Set<string>());
  const streamTimer = useRef<number>();

  const loadThread = useCallback(
    async (bot: PlatformBot) => {
      // Cluster conversations live in this workspace. Reads would rediscover the
      // same inventory without retrieving any history or changing unread state.
      if (bot.runtime)
        return [{ items: threads.current.get(bot.id) ?? [] }, bot] as const;
      return Promise.all([
        client.listMessages(bot.id),
        client.markRead(bot.id),
      ]);
    },
    [client],
  );

  const openBot = useCallback(
    async (selectedBot: PlatformBot) => {
      const botId = selectedBot.id;
      const current = ++ticket.current;
      setSelectedId(botId);
      setPanel({ type: 'none' });
      setStreamingId(undefined);
      setPendingSend(pendingByBot.current.has(botId));
      setNotice(undefined);
      setInfoError(undefined);
      setMemoryQuery('');
      setThreadLoading(true);
      try {
        const [thread, read] = await loadThread(selectedBot);
        if (current !== ticket.current) return;
        const merged = mergeMessages(
          thread.items,
          threads.current.get(botId) ?? [],
        );
        threads.current.set(botId, merged);
        setMessages(merged);
        setBots(items => items.map(bot => (bot.id === read.id ? read : bot)));
      } catch (err) {
        if (current !== ticket.current) return;
        setMessages([]);
        setNotice(messageOf(err));
      } finally {
        if (current === ticket.current) setThreadLoading(false);
      }
    },
    [loadThread],
  );

  useEffect(() => {
    let cancelled = false;
    client
      .mediaBase()
      .then(base => {
        if (!cancelled) setMediaBase(base);
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, [client]);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(undefined);
    (async () => {
      try {
        const workspace = await client.listWorkspace();
        if (cancelled) return;
        setCluster(workspace.cluster ?? initialCluster);
        setBots(workspace.items);
        setGroups(workspace.groups);
        const target = workspace.items.find(
          item => item.id === initialDraft?.botId,
        );
        if (initialDraft && !target)
          setNotice('Bot indisponível. O pedido não foi enviado.');
        const first = target ?? workspace.items[0];
        if (!first) {
          setSelectedId(undefined);
          setMessages([]);
          setLoading(false);
          return;
        }
        const [thread, read] = await loadThread(first);
        if (cancelled) return;
        setSelectedId(first.id);
        threads.current.set(first.id, thread.items);
        setMessages(thread.items);
        setBots(items => items.map(bot => (bot.id === read.id ? read : bot)));
        setLoading(false);
      } catch (err) {
        if (!cancelled) {
          setError(messageOf(err));
          setLoading(false);
        }
      }
    })().catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, [client, reloadKey, initialDraft, initialCluster, loadThread]);

  useEffect(() => {
    if (panel.type !== 'info' || !selectedId || kagent?.configured)
      return undefined;
    let cancelled = false;
    setInfoLoading(true);
    (async () => {
      try {
        const [memory, routineList, connectionList] = await Promise.all([
          client.listMemory(selectedId, memoryQuery),
          client.listRoutines(selectedId),
          client.listConnections(selectedId),
        ]);
        if (cancelled) return;
        setMemories(memory.items);
        setRoutines(routineList.items);
        setConnections(connectionList.items);
        setInfoError(undefined);
      } catch (err) {
        if (!cancelled) setInfoError(messageOf(err));
      } finally {
        if (!cancelled) setInfoLoading(false);
      }
    })().catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, [client, memoryQuery, panel.type, selectedId, kagent?.configured]);

  useEffect(
    () => () => {
      if (streamTimer.current !== undefined) {
        window.clearTimeout(streamTimer.current);
      }
    },
    [],
  );

  const selected = bots.find(bot => bot.id === selectedId);
  const avatarState = botAvatarState({
    pending: pendingSend,
    streaming: Boolean(streamingId),
  });

  const showIfCurrent = (botId: string, items: ChatMessage[]) => {
    threads.current.set(botId, items);
    if (selectedIdRef.current === botId) setMessages(items);
  };

  const send = async (
    text: string,
    attachments: ChatAttachmentInput[],
    action?: UiActionInput,
  ) => {
    const botId = selectedIdRef.current;
    if (!botId) return;
    pendingByBot.current.add(botId);
    setPendingSend(true);
    setNotice(undefined);
    try {
      const sent = await client.sendMessage(botId, {
        text,
        attachments,
        action,
      });
      setDraft(current => (current?.botId === botId ? undefined : current));
      const merged = mergeMessages(threads.current.get(botId) ?? [], [
        sent.userMessage,
        sent.botMessage,
      ]);
      showIfCurrent(botId, merged);
      if (selectedIdRef.current !== botId) return;
      if (sent.botMessage.metrics) return;
      setStreamingId(sent.botMessage.id);
      if (streamTimer.current !== undefined) {
        window.clearTimeout(streamTimer.current);
      }
      const finishedId = sent.botMessage.id;
      streamTimer.current = window.setTimeout(() => {
        setStreamingId(current =>
          current === finishedId ? undefined : current,
        );
      }, 400);
    } catch (err) {
      if (selectedIdRef.current === botId) setNotice(messageOf(err));
      throw err;
    } finally {
      pendingByBot.current.delete(botId);
      if (selectedIdRef.current === botId) setPendingSend(false);
    }
  };

  const react = async (messageId: string, emoji: ReactionEmoji) => {
    const botId = selectedIdRef.current;
    if (!botId) return;
    try {
      const updated = await client.toggleReaction(botId, messageId, emoji);
      const known = threads.current.get(botId) ?? [];
      showIfCurrent(
        botId,
        known.map(message => (message.id === updated.id ? updated : message)),
      );
    } catch (err) {
      if (selectedIdRef.current === botId) setNotice(messageOf(err));
    }
  };

  const removeMemory = async (memoryId: string) => {
    const botId = selectedIdRef.current;
    if (!botId) return;
    const generation = ticket.current;
    try {
      await client.deleteMemory(botId, memoryId);
      if (selectedIdRef.current !== botId || ticket.current !== generation) {
        return;
      }
      setMemories(current => current.filter(memory => memory.id !== memoryId));
      setInfoError(undefined);
    } catch (err) {
      if (selectedIdRef.current === botId && ticket.current === generation) {
        setInfoError(messageOf(err));
      }
    }
  };

  const toggleRoutine = async (routineId: string, enabled: boolean) => {
    const botId = selectedIdRef.current;
    if (!botId) return;
    const generation = ticket.current;
    try {
      const updated = await client.setRoutineEnabled(botId, routineId, enabled);
      if (selectedIdRef.current !== botId || ticket.current !== generation) {
        return;
      }
      setRoutines(current =>
        current.map(routine => (routine.id === updated.id ? updated : routine)),
      );
      setInfoError(undefined);
    } catch (err) {
      if (selectedIdRef.current !== botId || ticket.current !== generation) {
        return;
      }
      setRoutines(current => [...current]);
      setInfoError(messageOf(err));
    }
  };

  const create = async (input: CreateBotInput) => {
    setCreatePending(true);
    setCreateError(undefined);
    try {
      const bot = await client.createBot(input);
      const workspace = await client.listWorkspace();
      setBots(workspace.items);
      setGroups(workspace.groups);
      setCreateOpen(false);
      setShowBots(false);
      await openBot(bot);
    } catch (err) {
      setCreateError(messageOf(err));
    } finally {
      setCreatePending(false);
    }
  };

  const closePanel = () => setPanel({ type: 'none' });

  const drawer = () => {
    switch (panel.type) {
      case 'none':
        return null;
      case 'info':
        return selected ? (
          <BotInfoPanel
            bot={selected}
            memories={memories}
            routines={routines}
            connections={connections}
            memoryQuery={memoryQuery}
            loading={infoLoading}
            error={infoError}
            onSearchMemory={setMemoryQuery}
            onDeleteMemory={memoryId => {
              void removeMemory(memoryId);
            }}
            onToggleRoutine={(routineId, enabled) => {
              void toggleRoutine(routineId, enabled);
            }}
            onClose={closePanel}
            avatarState={avatarState}
          />
        ) : null;
      case 'artifact':
        return (
          <ArtifactPanel
            artifact={panel.artifact}
            mediaBase={mediaBase}
            onClose={closePanel}
          />
        );
      default: {
        const exhaustive: never = panel;
        return exhaustive;
      }
    }
  };

  if (loading) {
    return (
      <main className="pb-root pb-loading" data-testid="bots-loading">
        <Skeleton width={240} height={36} />
        <Skeleton width={420} height={18} />
        <Skeleton width={380} height={18} />
      </main>
    );
  }

  if (error) {
    return (
      <main className="pb-root pb-center">
        <Text as="p" color="danger">
          {error}
        </Text>
        <Button
          variant="secondary"
          onPress={() => setReloadKey(key => key + 1)}
        >
          Tentar de novo
        </Button>
      </main>
    );
  }

  if (kagent?.configured && !selected)
    return (
      <main className="pb-root pb-center">
        <Text as="h1" variant="title-small" weight="bold">
          Nenhum agente no cluster
        </Text>
        <Text as="p" variant="body-medium">
          O cluster {kagent.clusterName} não tem agentes em kagent ou
          platform-bots.
        </Text>
        {notice && <p role="alert">{notice}</p>}
        <Button onPress={() => setReloadKey(key => key + 1)}>Atualizar</Button>
      </main>
    );
  return (
    <main className="pb-root" data-cluster={kagent?.configured}>
      {kagent ? (
        <div className="pb-kagent" data-testid="kagent-cluster">
          <Text as="p" variant="body-small" color="secondary">
            {kagentClusterLabel(kagent)}
          </Text>
        </div>
      ) : null}
      <div
        className="pb-shell"
        data-list={showBots || !selected ? 'open' : 'closed'}
        data-drawer={panel.type === 'none' ? 'closed' : 'open'}
      >
        {selected && (
          <button
            type="button"
            className="pb-switch"
            aria-expanded={showBots}
            onClick={() => {
              closePanel();
              setShowBots(current => !current);
            }}
          >
            {showBots ? 'Voltar à conversa' : 'Trocar de bot'}
          </button>
        )}
        <BotSidebar
          groups={groups}
          bots={bots}
          selectedId={selectedId}
          busyId={pendingSend || streamingId ? selectedId : undefined}
          avatarState={avatarState}
          onSelect={botId => {
            setShowBots(false);
            const bot = bots.find(item => item.id === botId);
            if (bot) void openBot(bot);
          }}
          cluster={kagent?.configured ? kagent.clusterName : undefined}
          onCreate={() => {
            setCreateError(undefined);
            setCreateOpen(true);
          }}
        />
        {selected ? (
          <ChatThread
            key={selected.id}
            showMetrics={showMetrics}
            onMetricsChange={onMetricsChange}
            initialText={draft?.botId === selected.id ? draft.text : undefined}
            onDraftChange={text =>
              setDraft(current =>
                current?.botId === selected.id ? { ...current, text } : current,
              )
            }
            bot={selected}
            messages={messages}
            streamingMessageId={streamingId}
            pending={pendingSend}
            notice={notice}
            loading={threadLoading}
            infoOpen={panel.type === 'info'}
            mediaBase={mediaBase}
            onSend={send}
            onReact={(messageId, emoji) => {
              void react(messageId, emoji);
            }}
            onOpenArtifact={artifact =>
              setPanel({ type: 'artifact', artifact })
            }
            onOpenInfo={() =>
              setPanel(current =>
                current.type === 'info' ? { type: 'none' } : { type: 'info' },
              )
            }
          />
        ) : (
          <div className="pb-empty">
            <Text as="h2" variant="title-small" weight="bold">
              Nenhum bot ainda
            </Text>
            <Text as="p" variant="body-medium" color="secondary">
              Cria o primeiro com nome, cargo e instruções.
            </Text>
            <Button variant="primary" onPress={() => setCreateOpen(true)}>
              Novo bot
            </Button>
          </div>
        )}
        {drawer()}
      </div>
      <CreateBotDialog
        isOpen={createOpen}
        pending={createPending}
        error={createError}
        onOpenChange={setCreateOpen}
        onCreate={input => {
          void create(input);
        }}
      />
    </main>
  );
};
