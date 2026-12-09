import { rawMediaSrc, sanitizeHref, sanitizeMediaSrc } from './sanitize-href';

describe('sanitizeHref', () => {
  it('keeps http, https and mailto', () => {
    expect(sanitizeHref('https://example.com/payments-api')).toBe(
      'https://example.com/payments-api',
    );
    expect(sanitizeHref('http://example.com/a')).toBe('http://example.com/a');
    expect(sanitizeHref('mailto:ops@example.com')).toBe(
      'mailto:ops@example.com',
    );
  });

  it('drops javascript, data, protocol-relative and relative links', () => {
    const scriptUrl = ['java', 'script:alert(1)'].join('');
    expect(sanitizeHref(scriptUrl)).toBeUndefined();
    expect(sanitizeHref('data:text/html,hi')).toBeUndefined();
    expect(sanitizeHref('//example.com/a')).toBeUndefined();
    expect(
      sanitizeHref('/catalog/default/component/payments-api'),
    ).toBeUndefined();
    expect(sanitizeHref('')).toBeUndefined();
    expect(sanitizeHref(undefined)).toBeUndefined();
  });
});

describe('sanitizeMediaSrc', () => {
  it('keeps http(s) and same-origin paths', () => {
    expect(sanitizeMediaSrc('https://example.com/a.gif')).toBe(
      'https://example.com/a.gif',
    );
    expect(sanitizeMediaSrc('/api/platform-bots/media/rollout.gif')).toBe(
      '/api/platform-bots/media/rollout.gif',
    );
  });

  it('drops javascript, data and traversal', () => {
    expect(
      sanitizeMediaSrc(['java', 'script:alert(1)'].join('')),
    ).toBeUndefined();
    expect(sanitizeMediaSrc('data:image/gif;base64,AAAA')).toBeUndefined();
    expect(sanitizeMediaSrc('/api/../etc/passwd')).toBeUndefined();
  });
});

describe('rawMediaSrc', () => {
  it('builds a data URL only for image and video bytes', () => {
    expect(rawMediaSrc('AAAA', 'image/gif')).toBe('data:image/gif;base64,AAAA');
    expect(rawMediaSrc('AAAA', 'text/html')).toBeUndefined();
    expect(rawMediaSrc('<script>', 'image/png')).toBeUndefined();
  });
});
