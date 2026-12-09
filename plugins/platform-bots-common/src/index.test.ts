import { BOT_STATUSES, isBotStatus } from './index';

describe('platform-bots-common', () => {
  it('accepts only known statuses', () => {
    for (const s of BOT_STATUSES) expect(isBotStatus(s)).toBe(true);
    expect(isBotStatus('nope')).toBe(false);
    expect(isBotStatus(undefined)).toBe(false);
  });
});
