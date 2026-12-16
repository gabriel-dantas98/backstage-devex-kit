import { render } from '@testing-library/react';
import { BOT_AVATAR_PRESET_IDS } from '@devex-kit/backstage-plugin-platform-bots-common';
import { BOT_AVATAR_PRESETS } from '@devex-kit/backstage-plugin-ui-kit-react';
import { BotAvatar, botAvatarState } from './BotAvatar';

describe('botAvatarState', () => {
  it('splits a send into thinking and responding', () => {
    expect(botAvatarState({ pending: false, streaming: false })).toBe('idle');
    expect(botAvatarState({ pending: true, streaming: false })).toBe(
      'thinking',
    );
    expect(botAvatarState({ pending: false, streaming: true })).toBe(
      'responding',
    );
    expect(botAvatarState({ pending: true, streaming: true })).toBe(
      'responding',
    );
  });
});

describe('BotAvatar', () => {
  it('uses the stored preset and keeps the presence dot', () => {
    const { container } = render(
      <BotAvatar
        name="Deploy"
        botId="deploy-bot"
        preset="antena"
        status="active"
        state="thinking"
      />,
    );
    const svg = container.querySelector('svg');
    expect(svg).toHaveAttribute('data-preset', 'antena');
    expect(svg).toHaveAttribute('data-state', 'thinking');
    expect(container.querySelector('.pb-presence')).toBeInTheDocument();
  });

  it('matches the ids the API accepts', () => {
    expect(BOT_AVATAR_PRESETS.map(preset => preset.id)).toEqual([
      ...BOT_AVATAR_PRESET_IDS,
    ]);
  });
});
