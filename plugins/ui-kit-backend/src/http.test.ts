import { ConfigReader } from '@backstage/config';
import { reader } from './http';

describe('service HTTP transport', () => {
  it.each([
    'http://example.org',
    'file:///etc',
    'https://user:password@example.org',
    'https://example.org/?token=x',
    'https://example.org/#query',
  ])('rejects unsafe configuration %s', baseUrl => {
    expect(() => reader(new ConfigReader({ baseUrl }))).toThrow();
  });
  it('never transmits credentials in cleartext, even to loopback', () => {
    expect(() =>
      reader(
        new ConfigReader({
          baseUrl: 'http://localhost:8181',
          token: 'example',
        }),
      ),
    ).toThrow();
  });
});
