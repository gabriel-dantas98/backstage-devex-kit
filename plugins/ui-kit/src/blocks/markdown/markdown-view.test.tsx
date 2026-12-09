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
});
