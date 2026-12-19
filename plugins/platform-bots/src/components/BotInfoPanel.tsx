import {
  Badge,
  Button,
  ButtonIcon,
  SearchField,
  Skeleton,
  Switch,
  Text,
} from '@backstage/ui';
import {
  modelLabel,
  type BotConnection,
  type BotMemory,
  type BotRoutine,
  type ConnectionStatus,
  type PlatformBot,
} from '@devex-kit/backstage-plugin-platform-bots-common';
import type { BotAvatarState } from '@devex-kit/backstage-plugin-ui-kit-react';
import { BotAvatar } from './BotAvatar';
import { IconClose } from './icons';
import { formatWhen, statusLabel } from './sections';
import { useDrawerFocus } from './useDrawerFocus';

const connectionLabel = (status: ConnectionStatus): string => {
  switch (status) {
    case 'connected':
      return 'Conectado';
    case 'disconnected':
      return 'Desconectado';
    default: {
      const exhaustive: never = status;
      return exhaustive;
    }
  }
};

export const BotInfoPanel = ({
  bot,
  memories,
  routines,
  connections,
  memoryQuery,
  loading = false,
  error,
  onSearchMemory,
  onDeleteMemory,
  onToggleRoutine,
  onClose,
  avatarState = 'idle',
}: {
  bot: PlatformBot;
  memories: BotMemory[];
  routines: BotRoutine[];
  connections: BotConnection[];
  memoryQuery: string;
  loading?: boolean;
  error?: string;
  onSearchMemory: (query: string) => void;
  onDeleteMemory: (memoryId: string) => void;
  onToggleRoutine: (routineId: string, enabled: boolean) => void;
  onClose: () => void;
  avatarState?: BotAvatarState;
}) => {
  const panelRef = useDrawerFocus(onClose);
  return (
    <aside
      ref={panelRef}
      className="pb-drawer"
      data-testid="bot-info-panel"
      aria-label={`Informações de ${bot.name}`}
      tabIndex={-1}
    >
      <header className="pb-drawer-head">
        <BotAvatar
          name={bot.name}
          botId={bot.id}
          preset={bot.avatarPreset}
          status={bot.status}
          state={avatarState}
          size="medium"
        />
        <div className="pb-drawer-id">
          <Text as="h2" variant="title-small" weight="bold">
            {bot.name}
          </Text>
          <Text as="p" variant="body-small" color="secondary">
            {bot.role} · {bot.runtime ? 'Agent' : statusLabel(bot.status)}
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
        {bot.runtime ? (
          <section className="pb-section">
            <h3>Origem</h3>
            <p>Cluster {bot.placement?.cluster}</p>
            <p>Namespace {bot.placement?.namespace}</p>
            <p>
              {bot.runtime === 'ag-ui'
                ? 'AG-UI configurado. Cada envio inicia uma execução independente.'
                : 'Somente inventário. Configure o servidor AG-UI para conversar.'}
            </p>
          </section>
        ) : (
          <>
            {error ? (
              <Text as="p" variant="body-small" color="danger">
                {error}
              </Text>
            ) : null}
            <section className="pb-section">
              <Text as="h3" variant="body-small" weight="bold">
                Instruções
              </Text>
              <Text as="p" variant="body-medium">
                {bot.instructions}
              </Text>
            </section>
            <section className="pb-section">
              <Text as="h3" variant="body-small" weight="bold">
                Modelo
              </Text>
              <Badge>{modelLabel(bot.model)}</Badge>
              {bot.placement ? (
                <Text as="p" variant="body-x-small" color="secondary">
                  {bot.placement.cluster} / {bot.placement.namespace}
                </Text>
              ) : null}
              {bot.lastRunAt ? (
                <Text as="p" variant="body-x-small" color="secondary">
                  Última execução {formatWhen(bot.lastRunAt)}
                </Text>
              ) : null}
            </section>
            <section className="pb-section">
              <Text as="h3" variant="body-small" weight="bold">
                Ferramentas
              </Text>
              <ul className="pb-tools">
                {bot.tools.map(tool => (
                  <li
                    key={tool.id}
                    data-enabled={tool.enabled ? 'true' : 'false'}
                  >
                    <Text as="span" variant="body-small" weight="bold">
                      {tool.name}
                    </Text>
                    <Text as="span" variant="body-x-small" color="secondary">
                      {tool.enabled ? tool.description : 'Desligada'}
                    </Text>
                  </li>
                ))}
              </ul>
            </section>
            <section className="pb-section">
              <Text as="h3" variant="body-small" weight="bold">
                Memória
              </Text>
              <SearchField
                aria-label="Buscar memória"
                size="small"
                placeholder="Buscar"
                value={memoryQuery}
                onChange={onSearchMemory}
              />
              {loading ? <Skeleton width="100%" height={48} /> : null}
              {!loading && memories.length === 0 ? (
                <Text as="p" variant="body-small" color="secondary">
                  {memoryQuery
                    ? 'Nada na memória com esse filtro.'
                    : 'Esse bot ainda não guardou nada.'}
                </Text>
              ) : null}
              {!loading && memories.length > 0 ? (
                <ul className="pb-memories">
                  {memories.map(memory => (
                    <li key={memory.id}>
                      <Text as="p" variant="body-small">
                        {memory.text}
                      </Text>
                      <div className="pb-memory-meta">
                        <Text
                          as="span"
                          variant="body-x-small"
                          color="secondary"
                        >
                          {formatWhen(memory.createdAt)}
                        </Text>
                        <Button
                          variant="tertiary"
                          size="small"
                          destructive
                          className="pb-memory-delete"
                          onPress={() => onDeleteMemory(memory.id)}
                        >
                          Apagar
                        </Button>
                      </div>
                    </li>
                  ))}
                </ul>
              ) : null}
            </section>
            <section className="pb-section">
              <Text as="h3" variant="body-small" weight="bold">
                Rotinas
              </Text>
              {routines.length === 0 ? (
                <Text as="p" variant="body-small" color="secondary">
                  Nenhuma rotina agendada.
                </Text>
              ) : (
                <ul className="pb-routines">
                  {routines.map(routine => (
                    <li key={routine.id}>
                      <Switch
                        label={routine.name}
                        isSelected={routine.enabled}
                        onChange={enabled =>
                          onToggleRoutine(routine.id, enabled)
                        }
                      />
                      <Text as="p" variant="body-x-small" color="secondary">
                        {routine.scheduleLabel}
                        {routine.nextRunAt
                          ? ` · próxima ${formatWhen(routine.nextRunAt)}`
                          : ''}
                      </Text>
                      <Text as="p" variant="body-small">
                        {routine.prompt}
                      </Text>
                    </li>
                  ))}
                </ul>
              )}
            </section>
            <section className="pb-section">
              <Text as="h3" variant="body-small" weight="bold">
                Conexões
              </Text>
              {connections.length === 0 ? (
                <Text as="p" variant="body-small" color="secondary">
                  Nenhuma conexão.
                </Text>
              ) : (
                <ul className="pb-connections">
                  {connections.map(connection => (
                    <li key={connection.id}>
                      <span>
                        <Text as="span" variant="body-small" weight="bold">
                          {connection.name}
                        </Text>
                        <Text
                          as="span"
                          variant="body-x-small"
                          color="secondary"
                        >
                          {connection.kind}
                        </Text>
                      </span>
                      <Badge
                        size="small"
                        data-status={
                          connection.status === 'connected'
                            ? 'success'
                            : 'queued'
                        }
                      >
                        {connectionLabel(connection.status)}
                      </Badge>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </>
        )}
      </div>
    </aside>
  );
};
