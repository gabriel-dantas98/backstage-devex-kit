import { useState } from 'react';
import { Button, Text } from '@backstage/ui';
import { acceptMediaSrc, sanitizeMediaSrc } from '../markdown/sanitize-href';
import { usePrefersReducedMotion } from './use-reduced-motion';
import './media-view.css';

export interface MediaCaption {
  src: string;
  srcLang: string;
  label: string;
}

export interface MediaViewProps {
  src: string;
  mediaType: string;
  alt: string;
  captions?: MediaCaption;
  onOpen?: () => void;
  openLabel?: string;
}

const isGif = (mediaType: string) => mediaType.toLowerCase() === 'image/gif';
const isImage = (mediaType: string) =>
  mediaType.toLowerCase().startsWith('image/');
const isVideo = (mediaType: string) =>
  mediaType.toLowerCase().startsWith('video/');

/** Image, GIF, or video. Video never autoplays. GIFs wait when motion is reduced. */
export const MediaView = ({
  src,
  mediaType,
  alt,
  captions,
  onOpen,
  openLabel = 'Open',
}: MediaViewProps) => {
  const reduced = usePrefersReducedMotion();
  const [playGif, setPlayGif] = useState(false);
  const safe = acceptMediaSrc(src);
  const captionSrc = captions ? sanitizeMediaSrc(captions.src) : undefined;
  if (!safe) {
    return (
      <p className="dk-fallback" role="note">
        Media URL blocked
      </p>
    );
  }

  if (isVideo(mediaType)) {
    return (
      <div className="dk-media" data-testid="media-video">
        {captionSrc && captions ? (
          <video controls playsInline preload="metadata" aria-label={alt}>
            <source src={safe} type={mediaType} />

            <track
              kind="captions"
              src={captionSrc}
              srcLang={captions.srcLang}
              label={captions.label}
              default
            />
          </video>
        ) : (
          <video muted controls playsInline preload="metadata" aria-label={alt}>
            <source src={safe} type={mediaType} />
          </video>
        )}
        {onOpen ? (
          <Button variant="tertiary" size="small" onPress={onOpen}>
            {openLabel}
          </Button>
        ) : null}
      </div>
    );
  }

  if (!isImage(mediaType)) {
    return (
      <p className="dk-fallback" role="note">
        {alt}
      </p>
    );
  }

  const holdGif = isGif(mediaType) && reduced && !playGif;
  if (holdGif) {
    return (
      <div className="dk-media dk-media-still" data-testid="media-gif-paused">
        <Text as="p" variant="body-small">
          {alt}
        </Text>
        <Button
          variant="secondary"
          size="small"
          onPress={() => setPlayGif(true)}
        >
          Play animation
        </Button>
      </div>
    );
  }

  const image = (
    <img src={safe} alt={onOpen ? '' : alt} loading="lazy" decoding="async" />
  );
  if (!onOpen) {
    return (
      <div className="dk-media" data-testid="media-image">
        {image}
      </div>
    );
  }
  return (
    <div className="dk-media" data-testid="media-image">
      <button
        type="button"
        className="dk-media-open"
        aria-label={alt}
        onClick={onOpen}
      >
        {image}
      </button>
    </div>
  );
};
