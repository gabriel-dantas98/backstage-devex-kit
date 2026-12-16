import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { rawMediaSrc } from '../markdown/sanitize-href';
import { MediaView } from './media-view';

const matchMedia = (matches: boolean) => {
  window.matchMedia = (query: string) =>
    ({
      matches: query.includes('reduce') ? matches : false,
      media: query,
      addEventListener: () => undefined,
      removeEventListener: () => undefined,
      dispatchEvent: () => false,
      onchange: null,
      addListener: () => undefined,
      removeListener: () => undefined,
    } as MediaQueryList);
};

describe('MediaView', () => {
  afterEach(() => {
    Reflect.deleteProperty(window, 'matchMedia');
  });

  it('lazy-loads an image and opens it', async () => {
    const onOpen = jest.fn();
    render(
      <MediaView
        src="https://example.com/shot.png"
        mediaType="image/png"
        alt="Deploy shot"
        onOpen={onOpen}
      />,
    );
    const img = document.querySelector('img');
    expect(img).toHaveAttribute('loading', 'lazy');
    expect(img).toHaveAttribute('alt', '');
    await userEvent.click(screen.getByRole('button', { name: 'Deploy shot' }));
    expect(onOpen).toHaveBeenCalled();
  });

  it('does not autoplay video', () => {
    render(
      <MediaView
        src="/media/rollout.mp4"
        mediaType="video/mp4"
        alt="Rollout clip"
        captions={{
          src: '/media/rollout.vtt',
          srcLang: 'pt',
          label: 'Português',
        }}
      />,
    );
    const video = screen.getByLabelText('Rollout clip') as HTMLVideoElement;
    expect(video.tagName).toBe('VIDEO');
    expect(video).not.toHaveAttribute('autoplay');
    expect(video.playsInline).toBe(true);
    expect(video.querySelector('track')).toHaveAttribute('kind', 'captions');
  });

  it('holds gifs when motion is reduced', async () => {
    matchMedia(true);
    render(
      <MediaView
        src="/media/rollout.gif"
        mediaType="image/gif"
        alt="Rollout gif"
      />,
    );
    expect(
      await screen.findByRole('button', { name: 'Play animation' }),
    ).toBeInTheDocument();
    expect(document.querySelector('img')).toBeNull();
    await userEvent.click(
      screen.getByRole('button', { name: 'Play animation' }),
    );
    expect(document.querySelector('img')).toHaveAttribute(
      'src',
      '/media/rollout.gif',
    );
  });

  it('renders a raw gif or png data url', () => {
    const gif = rawMediaSrc('R0lGODlhAQABAAAAACw=', 'image/gif');
    const png = rawMediaSrc('iVBORw0KGgo=', 'image/png');
    const { rerender } = render(
      <MediaView src={gif ?? ''} mediaType="image/gif" alt="Raw gif" />,
    );
    expect(document.querySelector('img')).toHaveAttribute('src', gif);
    expect(screen.queryByText('Media URL blocked')).toBeNull();
    rerender(<MediaView src={png ?? ''} mediaType="image/png" alt="Raw png" />);
    expect(document.querySelector('img')).toHaveAttribute('src', png);
  });

  it('blocks svg and html data urls', () => {
    const { rerender } = render(
      <MediaView
        src="data:image/svg+xml;base64,PHN2Zy8+"
        mediaType="image/svg+xml"
        alt="svg"
      />,
    );
    expect(screen.getByRole('note')).toHaveTextContent('Media URL blocked');
    expect(document.querySelector('img')).toBeNull();
    rerender(
      <MediaView
        src="data:text/html;base64,PGh0bWw+"
        mediaType="text/html"
        alt="html"
      />,
    );
    expect(screen.getByRole('note')).toHaveTextContent('Media URL blocked');
    expect(document.querySelector('img')).toBeNull();
  });

  it('blocks a javascript media url', () => {
    render(
      <MediaView
        src={['java', 'script:alert(1)'].join('')}
        mediaType="image/gif"
        alt="nope"
      />,
    );
    expect(screen.getByRole('note')).toHaveTextContent('Media URL blocked');
    expect(document.querySelector('img')).toBeNull();
  });
});
