import { PlatformBotsApiError, PlatformBotsClient } from './PlatformBotsClient';

const json = (body: unknown, status = 200) =>
  Promise.resolve({
    ok: status >= 200 && status < 300,
    status,
    json: async () => body,
  } as Response);

describe('PlatformBotsClient', () => {
  const discoveryApi = {
    getBaseUrl: async () => 'http://bots.test/api/platform-bots',
  };

  it('lists the workspace and posts a message', async () => {
    const fetch = jest
      .fn()
      .mockImplementationOnce(() => json({ items: [], groups: [] }))
      .mockImplementationOnce(() =>
        json({ userMessage: { id: 'u' }, botMessage: { id: 'b' } }, 201),
      );
    const client = new PlatformBotsClient({
      discoveryApi,
      fetchApi: { fetch },
    });

    await expect(client.listWorkspace()).resolves.toEqual({
      items: [],
      groups: [],
    });
    await client.sendMessage('deploy-bot', { text: 'ping' });

    expect(fetch).toHaveBeenNthCalledWith(
      1,
      'http://bots.test/api/platform-bots/bots',
      expect.objectContaining({ method: 'GET' }),
    );
    expect(fetch).toHaveBeenNthCalledWith(
      2,
      'http://bots.test/api/platform-bots/bots/deploy-bot/messages',
      expect.objectContaining({
        method: 'POST',
        body: JSON.stringify({ text: 'ping' }),
      }),
    );
  });

  it('reads the backend error message', async () => {
    const fetch = jest
      .fn()
      .mockImplementation(() =>
        json({ error: { message: 'Mensagem vazia.' } }, 400),
      );
    const client = new PlatformBotsClient({
      discoveryApi,
      fetchApi: { fetch },
    });
    await expect(
      client.sendMessage('deploy-bot', { text: '' }),
    ).rejects.toEqual(expect.any(PlatformBotsApiError));
    await expect(
      client.sendMessage('deploy-bot', { text: '' }),
    ).rejects.toThrow('Mensagem vazia.');
  });

  it('encodes the memory query and treats 204 as empty', async () => {
    const fetch = jest
      .fn()
      .mockImplementationOnce(() => json({ items: [] }))
      .mockImplementationOnce(() =>
        Promise.resolve({
          ok: true,
          status: 204,
          json: async () => {
            throw new Error('no body');
          },
        } as unknown as Response),
      );
    const client = new PlatformBotsClient({
      discoveryApi,
      fetchApi: { fetch },
    });
    await client.listMemory('deploy bot', 'sexta feira');
    await expect(
      client.deleteMemory('deploy bot', 'mem/1'),
    ).resolves.toBeUndefined();
    expect(fetch.mock.calls[0][0]).toBe(
      'http://bots.test/api/platform-bots/bots/deploy%20bot/memory?q=sexta%20feira',
    );
    expect(fetch.mock.calls[1][0]).toBe(
      'http://bots.test/api/platform-bots/bots/deploy%20bot/memory/mem%2F1',
    );
  });
});
