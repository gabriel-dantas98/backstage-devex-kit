import {
  BOT_AVATAR_PRESET_IDS,
  BOT_STATUSES,
  readBotDraft,
  classifyPart,
  grantsFor,
  isActivityStatus,
  isBotAvatarPresetId,
  isBotStatus,
  isKnownModel,
  isKnownTool,
  isReactionEmoji,
  modelLabel,
} from './index';

describe('platform-bots-common', () => {
  it('accepts only known statuses', () => {
    for (const status of BOT_STATUSES) expect(isBotStatus(status)).toBe(true);
    expect(isBotStatus('nope')).toBe(false);
    expect(isBotStatus(undefined)).toBe(false);
  });

  it('guards activity and reactions', () => {
    expect(isActivityStatus('done')).toBe(true);
    expect(isActivityStatus('streaming')).toBe(false);
    expect(isReactionEmoji('👍')).toBe(true);
    expect(isReactionEmoji('🔥')).toBe(false);
  });

  it('knows models and tools', () => {
    expect(isKnownModel('grok-4')).toBe(true);
    expect(isKnownModel('local-llm')).toBe(false);
    expect(isKnownTool('catalog.search')).toBe(true);
    expect(modelLabel('grok-4')).toBe('Grok 4');
    expect(modelLabel('custom')).toBe('custom');
  });

  it('accepts catalog avatar ids and rejects logo homages', () => {
    expect(isBotAvatarPresetId('antena')).toBe(true);
    expect(isBotAvatarPresetId('grafico')).toBe(true);
    expect(isBotAvatarPresetId('grafana')).toBe(false);
    expect(isBotAvatarPresetId('datadog')).toBe(false);
    expect(isBotAvatarPresetId('kube')).toBe(false);
    expect(BOT_AVATAR_PRESET_IDS).toHaveLength(21);
  });
  it('classifies kagent 1.0 parts without a kind field', () => {
    expect(classifyPart({ text: 'olá' })).toEqual({
      content: 'text',
      text: 'olá',
      thought: false,
    });
    expect(
      classifyPart({
        text: 'pensei',
        metadata: { 'kagent.dev/a2a/thought': true },
      }).content,
    ).toBe('text');
    expect(
      classifyPart({
        text: 'escondido',
        metadata: { 'kagent.dev/a2a/part-type': 'function_call' },
      }).content,
    ).toBe('empty');
    expect(
      classifyPart({
        data: { name: 'k8s_get_resources', args: { namespace: 'demo' } },
        metadata: { 'kagent.dev/a2a/part-type': 'function_call' },
      }),
    ).toMatchObject({ content: 'data', partType: 'function_call' });
    expect(
      classifyPart({
        url: 'media/rollout.gif',
        mediaType: 'image/gif',
        filename: 'rollout.gif',
      }),
    ).toMatchObject({ content: 'file', source: 'url', mediaType: 'image/gif' });
    expect(classifyPart({ raw: 'AAAA', mediaType: 'image/png' }).content).toBe(
      'file',
    );
    expect(
      classifyPart({
        mediaType: 'video/mp4',
        metadata: { 'devex-kit/artifact-id': 'art-1' },
      }),
    ).toMatchObject({
      content: 'file',
      source: 'artifact',
      artifactId: 'art-1',
    });
  });

  it('marks only the requested tools as enabled', () => {
    const grants = grantsFor(['catalog.search']);
    expect(grants.find(tool => tool.id === 'catalog.search')?.enabled).toBe(
      true,
    );
    expect(grants.find(tool => tool.id === 'github.prs')?.enabled).toBe(false);
    expect(grants).toHaveLength(6);
  });
});

it('accepts bounded drafts and rejects malformed navigation state', () => {
  const botDraft = { botId: 'docs', text: 'Review changelog' };
  expect(readBotDraft({ botDraft })).toEqual(botDraft);
  for (const state of [
    null,
    {},
    { botDraft: 42 },
    { botDraft: { ...botDraft, text: ' ' } },
    { botDraft: { ...botDraft, text: 'a'.repeat(4001) } },
  ])
    expect(readBotDraft(state)).toBeUndefined();
});
