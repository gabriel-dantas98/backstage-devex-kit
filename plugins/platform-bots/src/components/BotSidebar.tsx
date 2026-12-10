import { useState } from 'react';
import { Badge, Button, SearchField, Text } from '@backstage/ui';
import type {
  BotGroup,
  PlatformBot,
} from '@devex-kit/backstage-plugin-platform-bots-common';
import { BotAvatar } from './BotAvatar';
import { filterBots, sectionsFor, statusLabel } from './sections';

export const BotSidebar = ({
  groups,
  bots,
  selectedId,
  busyId,
  onSelect,
  onCreate,
}: {
  groups: BotGroup[];
  bots: PlatformBot[];
  selectedId?: string;
  busyId?: string;
  onSelect: (botId: string) => void;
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
          <Text as="p" variant="body-x-small" color="secondary">
            Time de plataforma
          </Text>
        </div>
        <Button variant="secondary" size="small" onPress={onCreate}>
          Novo bot
        </Button>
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
                variant="body-x-small"
                weight="bold"
                color="secondary"
                className="pb-group-label"
              >
                {section.name}
              </Text>
              <ul className="pb-bot-list">
                {section.bots.map(bot => {
                  const selected = bot.id === selectedId;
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
                          status={bot.status}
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
                            variant="body-x-small"
                            color="secondary"
                            truncate
                          >
                            {bot.role}
                          </Text>
                          <span className="pb-sr">
                            {statusLabel(bot.status)}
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
