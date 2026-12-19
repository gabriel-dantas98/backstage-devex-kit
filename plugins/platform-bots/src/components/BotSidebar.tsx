import { useState } from 'react';
import { Badge, Button, SearchField, Text } from '@backstage/ui';
import type {
  BotGroup,
  PlatformBot,
} from '@devex-kit/backstage-plugin-platform-bots-common';
import type { BotAvatarState } from '@devex-kit/backstage-plugin-ui-kit-react';
import { BotAvatar } from './BotAvatar';
import { filterBots, sectionsFor, statusLabel } from './sections';

const activityLabel = (state: BotAvatarState): string => {
  switch (state) {
    case 'idle':
      return '';
    case 'thinking':
      return 'pensando';
    case 'responding':
      return 'respondendo';
    default: {
      const exhaustive: never = state;
      return exhaustive;
    }
  }
};

const runtimeLabel = { discovery: 'Inventário', 'ag-ui': 'AG-UI' };
export const BotSidebar = ({
  groups,
  bots,
  selectedId,
  busyId,
  avatarState = 'idle',
  onSelect,
  cluster,
  onCreate,
}: {
  groups: BotGroup[];
  bots: PlatformBot[];
  selectedId?: string;
  busyId?: string;
  avatarState?: BotAvatarState;
  onSelect: (botId: string) => void;
  cluster?: string;
  onCreate: () => void;
}) => {
  const [query, setQuery] = useState('');
  const sections = sectionsFor(groups, filterBots(bots, query));

  return (
    <aside className="pb-sidebar" data-testid="bot-sidebar">
      <div className="pb-side-head">
        <div className="pb-side-title">
          <Text as="h1" variant="title-small" weight="bold">
            Platform Bots
          </Text>
          <Text as="p" variant="body-small" color="secondary">
            {cluster ? `Cluster ${cluster}` : 'Ambiente de demonstração'}
          </Text>
        </div>
        {!cluster && (
          <Button variant="secondary" size="small" onPress={onCreate}>
            Novo bot
          </Button>
        )}
      </div>
      <SearchField
        aria-label="Buscar bots"
        size="small"
        value={query}
        onChange={setQuery}
        placeholder="Buscar"
      />
      <div className="pb-side-scroll">
        {sections.length === 0 ? (
          <Text as="p" variant="body-small" color="secondary">
            Nenhum bot com esse nome
          </Text>
        ) : (
          sections.map(section => (
            <section key={section.id} className="pb-group">
              <Text
                as="h2"
                variant="body-small"
                weight="bold"
                color="secondary"
                className="pb-group-label"
              >
                {section.name}
              </Text>
              <ul className="pb-bot-list">
                {section.bots.map(bot => {
                  const selected = bot.id === selectedId;
                  const state = selected ? avatarState : 'idle';
                  const activity = activityLabel(state);
                  const unread =
                    bot.unreadCount > 9 ? '9+' : String(bot.unreadCount);
                  return (
                    <li key={bot.id}>
                      <button
                        type="button"
                        className="pb-bot"
                        data-testid={`bot-${bot.id}`}
                        data-selected={selected ? 'true' : 'false'}
                        aria-current={selected ? 'true' : undefined}
                        onClick={() => onSelect(bot.id)}
                      >
                        <BotAvatar
                          name={bot.name}
                          botId={bot.id}
                          preset={bot.avatarPreset}
                          status={bot.status}
                          state={state}
                          busy={bot.id === busyId}
                        />
                        <span className="pb-bot-copy">
                          <Text
                            as="span"
                            variant="body-medium"
                            weight="bold"
                            truncate
                          >
                            {bot.name}
                          </Text>
                          <Text
                            as="span"
                            variant="body-small"
                            color="secondary"
                            truncate
                          >
                            {bot.role}
                          </Text>
                          <span className="pb-sr">
                            {bot.runtime
                              ? runtimeLabel[bot.runtime]
                              : statusLabel(bot.status)}
                            {activity ? `, ${activity}` : ''}
                            {bot.unreadCount > 0
                              ? `, ${bot.unreadCount} não lidas`
                              : ''}
                          </span>
                        </span>
                        {bot.unreadCount > 0 ? (
                          <Badge size="small" aria-hidden="true">
                            {unread}
                          </Badge>
                        ) : null}
                      </button>
                    </li>
                  );
                })}
              </ul>
            </section>
          ))
        )}
      </div>
    </aside>
  );
};
