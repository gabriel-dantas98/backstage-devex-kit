const SAFE_PROTOCOLS = new Set(['http:', 'https:', 'mailto:']);

const hasUnsafeChar = (value: string): boolean => {
  for (const char of value) {
    const code = char.charCodeAt(0);
    if (code <= 32 || code === 127) return true;
  }
  return false;
};

/**
 * Keep http(s) and mailto. Drop javascript, data, protocol-relative, and
 * anything that is not an absolute URL of those schemes.
 */
export const sanitizeHref = (
  href: string | undefined | null,
): string | undefined => {
  if (typeof href !== 'string') return undefined;
  const trimmed = href.trim();
  if (!trimmed || trimmed.startsWith('//') || hasUnsafeChar(trimmed)) {
    return undefined;
  }
  let url: URL;
  try {
    url = new URL(trimmed);
  } catch {
    return undefined;
  }
  if (!SAFE_PROTOCOLS.has(url.protocol)) return undefined;
  if (url.protocol === 'mailto:' && url.pathname.length === 0) return undefined;
  return url.href;
};

/** http(s) only, plus a same-origin path that does not climb directories. */
export const sanitizeMediaSrc = (
  src: string | undefined | null,
): string | undefined => {
  if (typeof src !== 'string') return undefined;
  const trimmed = src.trim();
  if (!trimmed || trimmed.startsWith('//') || hasUnsafeChar(trimmed)) {
    return undefined;
  }
  if (
    trimmed.startsWith('/') &&
    !trimmed.startsWith('//') &&
    !trimmed.includes('..')
  ) {
    return trimmed;
  }
  try {
    const url = new URL(trimmed);
    if (url.protocol === 'http:' || url.protocol === 'https:') return url.href;
  } catch {
    return undefined;
  }
  return undefined;
};

const SAFE_DATA_TYPES = new Set([
  'image/gif',
  'image/png',
  'image/jpeg',
  'image/webp',
  'image/avif',
  'video/mp4',
  'video/webm',
  'video/ogg',
  'audio/mpeg',
  'audio/mp4',
  'audio/wav',
  'audio/ogg',
  'audio/webm',
]);
const BASE64 = /^[a-z0-9+/=\s]+$/i;

/**
 * Build a data URL from proto `raw` bytes.
 * Raster, audio and video only. `image/svg+xml` and `text/html` are refused.
 */
export const rawMediaSrc = (
  raw: string,
  mediaType: string,
): string | undefined => {
  const type = mediaType.trim().toLowerCase();
  if (!SAFE_DATA_TYPES.has(type) || !BASE64.test(raw) || !raw.trim()) {
    return undefined;
  }
  return `data:${type};base64,${raw.replace(/\s/g, '')}`;
};

/**
 * http(s), a same-origin path, or a data URL `rawMediaSrc` would emit.
 * A hand-written `data:` URL of any other type stays blocked.
 */
export const acceptMediaSrc = (
  src: string | undefined | null,
): string | undefined => {
  const plain = sanitizeMediaSrc(src);
  if (plain) return plain;
  if (typeof src !== 'string') return undefined;
  const trimmed = src.trim();
  if (!trimmed || hasUnsafeChar(trimmed)) return undefined;
  const match = /^data:([^;,]+);base64,([a-z0-9+/=]+)$/i.exec(trimmed);
  if (!match) return undefined;
  return rawMediaSrc(match[2], match[1]);
};
