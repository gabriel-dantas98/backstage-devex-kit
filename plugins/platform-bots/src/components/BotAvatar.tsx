import type { BotStatus } from '@devex-kit/backstage-plugin-platform-bots-common';

const initialsOf = (name: string, size: 'small' | 'medium') => {
  const letters = name
    .split(' ')
    .map(part => part[0] ?? '')
    .join('')
    .toUpperCase();
  return size === 'small' ? letters.slice(0, 1) : letters.slice(0, 2);
};

/** Initials mark. BUI Avatar requires an image src; these bots do not have photos. */
export const BotAvatar = ({
  name,
  status,
  busy = false,
  size = 'small',
}: {
  name: string;
  status: BotStatus;
  busy?: boolean;
  size?: 'small' | 'medium';
}) => (
  <span
    className="pb-avatar"
    data-status={status}
    data-busy={busy ? 'true' : 'false'}
    data-size={size}
  >
    <span className="pb-avatar-face" aria-hidden="true">
      {initialsOf(name, size)}
    </span>
    <span className="pb-presence" />
  </span>
);
