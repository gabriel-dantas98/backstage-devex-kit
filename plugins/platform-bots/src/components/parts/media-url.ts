import {
  rawMediaSrc,
  sanitizeMediaSrc,
} from '@devex-kit/backstage-plugin-ui-kit-react';

/** `media/name` is a file served by this plugin. Anything else must be http(s). */
export const resolveMediaUrl = (
  url: string | undefined,
  mediaBase: string,
): string | undefined => {
  if (!url) return undefined;
  if (
    url.startsWith('media/') &&
    !url.includes('..') &&
    !url.includes('\\') &&
    !url.includes('?')
  ) {
    if (!mediaBase) return undefined;
    return `${mediaBase.replace(/\/$/, '')}/${url}`;
  }
  return sanitizeMediaSrc(url);
};

export const fileSrc = (
  source: 'url' | 'raw' | 'artifact',
  url: string | undefined,
  raw: string | undefined,
  mediaType: string,
  mediaBase: string,
): string | undefined => {
  if (source === 'raw' && raw) return rawMediaSrc(raw, mediaType);
  return resolveMediaUrl(url, mediaBase);
};
