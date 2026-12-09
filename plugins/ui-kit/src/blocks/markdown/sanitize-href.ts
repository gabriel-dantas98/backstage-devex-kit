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

const SAFE_MEDIA = /^(image|video)\/[a-z0-9][a-z0-9.+-]*$/i;
const BASE64 = /^[a-z0-9+/=\s]+$/i;

/** Build a data URL from proto `raw` bytes. Refuses non-media types. */
export const rawMediaSrc = (
  raw: string,
  mediaType: string,
): string | undefined => {
  if (!SAFE_MEDIA.test(mediaType) || !BASE64.test(raw)) return undefined;
  return `data:${mediaType};base64,${raw.replace(/\s/g, '')}`;
};
