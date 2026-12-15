import type { BotStatus } from '@devex-kit/backstage-plugin-platform-bots-common';
import {
  BotAvatarArt,
  resolveBotAvatarPreset,
  type BotAvatarState,
} from '@devex-kit/backstage-plugin-ui-kit-react';

export const botAvatarState = ({
  pending,
  streaming,
}: {
  pending: boolean;
  streaming: boolean;
}): BotAvatarState => {
  if (streaming) return 'responding';
  if (pending) return 'thinking';
  return 'idle';
};

/** Pixel robot plus the presence dot. The sprite is decorative; the name sits beside it. */
export const BotAvatar = ({
  name,
  botId,
  preset,
  status,
  state = 'idle',
  busy = false,
  size = 'small',
}: {
  name: string;
  botId?: string;
  preset?: string;
  status: BotStatus;
  state?: BotAvatarState;
  busy?: boolean;
  size?: 'small' | 'medium';
}) => {
  const art = resolveBotAvatarPreset(botId ?? name, preset);
  return (
    <span
      className="pb-avatar"
      data-status={status}
      data-busy={busy ? 'true' : 'false'}
      data-size={size}
      data-state={state}
    >
      <BotAvatarArt
        preset={art.id}
        botId={botId ?? name}
        state={state}
        size={size === 'medium' ? 40 : 32}
        tile="auto"
      />
      <span className="pb-presence" />
    </span>
  );
};
