import { useCallback, useEffect, useRef, useState } from 'react';
import { Button, Skeleton, Text } from '@backstage/ui';
import type {
  BotConnection,
  BotGroup,
  BotMemory,
  BotRoutine,
  ChatArtifact,
  ChatAttachmentInput,
  ChatMessage,
  CreateBotInput,
  PlatformBot,
  ReactionEmoji,
} from '@devex-kit/backstage-plugin-platform-bots-common';
import type { PlatformBotsApi } from '../api/PlatformBotsClient';
import { ArtifactPanel } from './ArtifactPanel';
import { BotInfoPanel } from './BotInfoPanel';
import { BotSidebar } from './BotSidebar';
import { ChatThread } from './ChatThread';
import { CreateBotDialog } from './CreateBotDialog';
import { SideSheet } from './SideSheet';
import './platform-bots.css';

type Panel =
  | { type: 'none' }
  | { type: 'info' }
  | { type: 'artifact'; artifact: ChatArtifact };

const messageOf = (error: unknown): string =>
  error instanceof Error ? error.message : String(error);

export const BotsWorkspace = ({ client }: { client: PlatformBotsApi }) => {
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
  const ticket = useRef(0);
  const selectedIdRef = useRef(selectedId);
  selectedIdRef.current = selectedId;
  const streamTimer = useRef<number>();

  const openBot = useCallback(
    async (botId: string) => {
      const current = ++ticket.current;
      setSelectedId(botId);
      setPanel({ type: 'none' });
      setStreamingId(undefined);
      setPendingSend(false);
      setNotice(undefined);
      setInfoError(undefined);
      setMemoryQuery('');
      setThreadLoading(true);
      try {
        const [thread, read] = await Promise.all([
          client.listMessages(botId),
          client.markRead(botId),
        ]);
        if (current !== ticket.current) return;
        setMessages(thread.items);
        setBots(items => items.map(bot => (bot.id === read.id ? read : bot)));
      } catch (err) {
        if (current !== ticket.current) return;
        setMessages([]);
        setNotice(messageOf(err));
      } finally {
        if (current === ticket.current) setThreadLoading(false);
      }
    },
    [client],
  );

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(undefined);
    (async () => {
      try {
        const workspace = await client.listWorkspace();
        if (cancelled) return;
        setBots(workspace.items);
        setGroups(workspace.groups);
        const first = workspace.items[0];
        if (!first) {
          setSelectedId(undefined);
          setMessages([]);
          setLoading(false);
          return;
        }
        const [thread, read] = await Promise.all([
          client.listMessages(first.id),
          client.markRead(first.id),
        ]);
        if (cancelled) return;
        setSelectedId(first.id);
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
  }, [client, reloadKey]);

  useEffect(() => {
    if (panel.type !== 'info' || !selectedId) return undefined;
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
  }, [client, memoryQuery, panel.type, selectedId]);

  useEffect(
    () => () => {
      if (streamTimer.current !== undefined) {
        window.clearTimeout(streamTimer.current);
      }
    },
    [],
  );

  const selected = bots.find(bot => bot.id === selectedId);

  const stillOn = (botId: string, generation: number) =>
    generation === ticket.current && selectedIdRef.current === botId;

  const send = async (text: string, attachments: ChatAttachmentInput[]) => {
    const botId = selectedIdRef.current;
    if (!botId) return;
    const generation = ticket.current;
    setPendingSend(true);
    setNotice(undefined);
    try {
      const sent = await client.sendMessage(botId, { text, attachments });
      if (!stillOn(botId, generation)) return;
      setMessages(current => [...current, sent.userMessage, sent.botMessage]);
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
      if (stillOn(botId, generation)) setNotice(messageOf(err));
      throw err;
    } finally {
      if (stillOn(botId, generation)) setPendingSend(false);
    }
  };

  const react = async (messageId: string, emoji: ReactionEmoji) => {
    const botId = selectedIdRef.current;
    if (!botId) return;
    const generation = ticket.current;
    try {
      const updated = await client.toggleReaction(botId, messageId, emoji);
      if (!stillOn(botId, generation)) return;
      setMessages(current =>
        current.map(message => (message.id === updated.id ? updated : message)),
      );
    } catch (err) {
      if (stillOn(botId, generation)) setNotice(messageOf(err));
    }
  };

  const removeMemory = async (memoryId: string) => {
    const botId = selectedIdRef.current;
    if (!botId) return;
    const generation = ticket.current;
    try {
      await client.deleteMemory(botId, memoryId);
      if (!stillOn(botId, generation)) return;
      setMemories(current => current.filter(memory => memory.id !== memoryId));
      setInfoError(undefined);
    } catch (err) {
      if (stillOn(botId, generation)) setInfoError(messageOf(err));
    }
  };

  const toggleRoutine = async (routineId: string, enabled: boolean) => {
    const botId = selectedIdRef.current;
    if (!botId) return;
    const generation = ticket.current;
    try {
      const updated = await client.setRoutineEnabled(botId, routineId, enabled);
      if (!stillOn(botId, generation)) return;
      setRoutines(current =>
        current.map(routine => (routine.id === updated.id ? updated : routine)),
      );
      setInfoError(undefined);
    } catch (err) {
      if (!stillOn(botId, generation)) return;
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
      await openBot(bot.id);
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
          <SideSheet label={selected.name} onClose={closePanel}>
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
            />
          </SideSheet>
        ) : null;
      case 'artifact':
        return (
          <SideSheet label={panel.artifact.title} onClose={closePanel}>
            <ArtifactPanel artifact={panel.artifact} onClose={closePanel} />
          </SideSheet>
        );
      default: {
        const exhaustive: never = panel;
        return exhaustive;
      }
    }
  };

  if (loading) {
    return (
      <div className="pb-root pb-loading" data-testid="bots-loading">
        <Skeleton width={240} height={36} />
        <Skeleton width={420} height={18} />
        <Skeleton width={380} height={18} />
      </div>
    );
  }

  if (error) {
    return (
      <div className="pb-root pb-center">
        <Text as="p" color="danger">
          {error}
        </Text>
        <Button
          variant="secondary"
          onPress={() => setReloadKey(key => key + 1)}
        >
          Tentar de novo
        </Button>
      </div>
    );
  }

  return (
    <div className="pb-root">
      <div
        className="pb-shell"
        data-drawer={panel.type === 'none' ? 'closed' : 'open'}
      >
        <BotSidebar
          groups={groups}
          bots={bots}
          selectedId={selectedId}
          busyId={pendingSend || streamingId ? selectedId : undefined}
          onSelect={botId => {
            void openBot(botId);
          }}
          onCreate={() => {
            setCreateError(undefined);
            setCreateOpen(true);
          }}
        />
        {selected ? (
          <ChatThread
            key={selected.id}
            bot={selected}
            messages={messages}
            streamingMessageId={streamingId}
            pending={pendingSend}
            notice={notice}
            loading={threadLoading}
            infoOpen={panel.type === 'info'}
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
    </div>
  );
};
