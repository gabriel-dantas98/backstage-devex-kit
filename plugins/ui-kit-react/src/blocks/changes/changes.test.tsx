import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { DiffViewer, PullRequestPreview, samplePullRequest } from './changes';
import { parsePatch, splitRows } from './diff';

describe('unified patch engine', () => {
  it('preserves file contents, notes and independent offsets across hunks', () => {
    const { lines, additions, deletions } = parsePatch(
      [
        'diff --git a/foo b/foo',
        '--- a/foo',
        '+++ b/foo',
        '@@ -9,2 +12,2 @@',
        ' before',
        '--- a',
        '+++ b',
        '\\ No newline at end of file',
        '@@ -20 +23 @@',
        '-  removed',
        '+  added\t',
      ].join('\r\n'),
    );
    expect(additions).toBe(2);
    expect(deletions).toBe(2);
    expect(lines).toMatchObject([
      { kind: 'header' },
      { kind: 'context', before: 9, after: 12, text: 'before' },
      { kind: 'removed', before: 10, text: '-- a' },
      { kind: 'added', after: 13, text: '++ b' },
      { kind: 'note' },
      { kind: 'header' },
      { kind: 'removed', before: 20, text: '  removed' },
      { kind: 'added', after: 23, text: '  added\t' },
    ]);
  });

  it('pairs a replacement then pads uneven hunks to preserve context alignment', () => {
    const { lines } = parsePatch('@@ -1,3 +1,4 @@\n-a\n-b\n+c\n same\n+d\n+e');
    expect(splitRows(lines)).toEqual([
      { full: lines[0] },
      { left: lines[1], right: lines[3] },
      { left: lines[2], right: undefined },
      { left: lines[4], right: lines[4] },
      { left: undefined, right: lines[5] },
      { left: undefined, right: lines[6] },
    ]);
  });
});

describe('change previews', () => {
  it('shows check outcomes and switches between files, layouts and overview', async () => {
    const user = userEvent.setup();
    render(<PullRequestPreview pullRequest={samplePullRequest} />);
    expect(screen.getByText('2 of 3 checks passed')).toBeVisible();
    expect(screen.getByText('+11')).toBeVisible();
    expect(screen.getByText('−1')).toBeVisible();
    await user.click(screen.getByRole('button', { name: /Files changed/ }));
    const file = screen.getByRole('button', {
      name: /src\/checkout\/retry.ts/,
    });
    expect(file).toHaveAttribute('aria-expanded', 'true');
    expect(screen.getByText('const attempts = 1;')).toBeVisible();
    await user.click(file);
    expect(screen.queryByText('const attempts = 1;')).not.toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Split' }));
    expect(file).toHaveAttribute('aria-expanded', 'false');
    expect(screen.getByRole('button', { name: 'Split' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    await user.click(file);
    expect(screen.getAllByText('const key = order.id;')).toHaveLength(2);
    await user.click(screen.getByRole('button', { name: 'Unified' }));
    expect(screen.getAllByText('const key = order.id;')).toHaveLength(1);
    await user.click(screen.getByRole('button', { name: 'Overview' }));
    expect(screen.getByText('Preview environment')).toBeVisible();
  });
  it('loads large patches in chunks, keeping the original change count', async () => {
    const user = userEvent.setup();
    const lines = Array.from({ length: 301 }, (_, i) => `+example ${i + 1}`);
    const patch = ['@@ -0,0 +1,301 @@', ...lines].join('\n');
    render(<DiffViewer files={[{ path: 'file.txt', patch }]} />);
    expect(screen.getAllByText('+301')).toHaveLength(2);
    expect(screen.queryByText('example 301')).not.toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Show 2 more lines' }));
    expect(screen.getByText('example 301')).toBeVisible();
    expect(screen.queryByText(/more lines/)).not.toBeInTheDocument();
  });

  it('renders untrusted text literally and handles missing patches and lists', () => {
    const { rerender } = render(
      <DiffViewer
        files={[
          { path: 'x', patch: '@@ -0,0 +1 @@\n+<img src=x>' },
          { path: 'logo.png' },
        ]}
      />,
    );
    expect(screen.getByText('<img src=x>')).toBeVisible();
    expect(screen.queryByRole('img')).not.toBeInTheDocument();
    expect(screen.getByText('No text patch available.')).toBeVisible();
    rerender(<DiffViewer files={[]} />);
    expect(screen.getByText('No changed files.')).toBeVisible();
  });
});
