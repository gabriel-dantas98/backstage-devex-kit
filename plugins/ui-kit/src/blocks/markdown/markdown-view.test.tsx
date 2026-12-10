import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MarkdownView } from './markdown-view';

const sample = [
  '**Plano**',
  '',
  '| Check | Estado |',
  '| --- | --- |',
  '| Pipeline | verde |',
  '',
  '- [x] Build 1842',
  '- [ ] Owner',
  '',
  '```yaml',
  'service: payments-api',
  '```',
  '',
  'Veja [payments](https://example.com/payments) e [ruim](javascript:alert(1)).',
  '',
  '<script>alert(1)</script>',
  '<img src=x onerror=alert(1)>',
].join('\n');

describe('MarkdownView', () => {
  it('renders gfm, copies code, and does not render raw html or javascript links', async () => {
    const writeText = jest.fn().mockResolvedValue(undefined);
    Object.assign(navigator, { clipboard: { writeText } });
    render(<MarkdownView markdown={sample} />);

    expect(screen.getByText('Pipeline')).toBeInTheDocument();
    expect(screen.getByText('verde')).toBeInTheDocument();
    expect(screen.getByRole('checkbox', { name: 'Completed' })).toBeChecked();
    expect(
      screen.getByRole('checkbox', { name: 'Incomplete' }),
    ).not.toBeChecked();
    expect(screen.getByText('service: payments-api')).toBeInTheDocument();

    const link = screen.getByRole('link', { name: 'payments' });
    expect(link).toHaveAttribute('href', 'https://example.com/payments');
    expect(link).toHaveAttribute('rel', 'noopener noreferrer');
    expect(link).toHaveAttribute('target', '_blank');
    expect(screen.getByText('ruim').closest('a')).toBeNull();
    expect(document.querySelector('script')).toBeNull();
    expect(document.querySelector('img')).toBeNull();

    await userEvent.click(screen.getByRole('button', { name: 'Copy code' }));
    expect(writeText).toHaveBeenCalledWith('service: payments-api');
  });

  it('keeps http image srcs and drops javascript, data and html images', () => {
    const script = ['java', 'script:alert(1)'].join('');
    render(
      <MarkdownView
        markdown={[
          '![shot](https://example.com/shot.png)',
          `![bad](${script})`,
          '![svg](data:image/svg+xml;base64,PHN2Zy8+)',
          '![html](data:text/html,hi)',
        ].join('\n\n')}
      />,
    );
    const images = document.querySelectorAll('img');
    expect(images).toHaveLength(1);
    expect(images[0]).toHaveAttribute('src', 'https://example.com/shot.png');
    expect(images[0].getAttribute('src')).not.toContain('data:');
  });

  it('does not pass an oversized markdown string through', () => {
    render(<MarkdownView markdown={'a'.repeat(100_001)} />);
    expect(screen.getByRole('note')).toHaveTextContent('Markdown truncated');
    const body = [...document.querySelectorAll('.dk-md p')]
      .map(node => node.textContent ?? '')
      .find(text => text.startsWith('a'));
    expect(body).toHaveLength(100_000);
  });
});
