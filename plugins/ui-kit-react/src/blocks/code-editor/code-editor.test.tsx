import { render, screen, fireEvent } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { TextEditor, YamlViewer } from './code-editor';
import { analyzeYaml, findOffsets } from './syntax';

describe('YAML and text tools', () => {
  it('highlights source, previews multi-document data and copies the active format', async () => {
    const user = userEvent.setup();
    const copy = jest.spyOn(navigator.clipboard, 'writeText');
    const source = 'name: payments-api\n---\nreplicas: 3';
    const { container } = render(<YamlViewer value={source} />);
    expect(container.querySelector('[data-token="key"]')).toHaveTextContent(
      'name',
    );
    const input = screen.getByRole('textbox', { name: 'manifest.yaml' });
    expect(input).toHaveAttribute('readonly');
    expect(input).toHaveValue(source);
    await user.click(screen.getByRole('button', { name: 'JSON' }));
    const json = JSON.stringify(
      [{ name: 'payments-api' }, { replicas: 3 }],
      null,
      2,
    );
    expect(screen.getByRole('textbox', { name: 'JSON preview' })).toHaveValue(
      json,
    );
    await user.click(screen.getByRole('button', { name: 'Copy' }));
    expect(copy).toHaveBeenCalledWith(json);
    copy.mockRestore();
  });

  it('identifies invalid lines, then revalidates after editing', () => {
    const onChange = jest.fn();
    render(
      <TextEditor language="yaml" defaultValue="a: 1" onChange={onChange} />,
    );
    const input = screen.getByRole('textbox');
    fireEvent.change(input, { target: { value: 'a: 1\na: 2' } });
    expect(screen.getByText(/Line 2, column 1/)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'JSON' })).toBeDisabled();
    fireEvent.change(input, { target: { value: 'b: true' } });
    expect(onChange).toHaveBeenLastCalledWith('b: true');
    expect(screen.getByText('Valid YAML')).toBeInTheDocument();
  });

  it('finds literal text across highlighted tokens, cycles matches and restores focus', async () => {
    const user = userEvent.setup();
    render(<YamlViewer value={'a: [1]\nb: [1]'} />);
    await user.click(screen.getByRole('button', { name: 'Find' }));
    const field = screen.getByRole('textbox', { name: 'Find in document' });
    expect(field).toHaveFocus();
    fireEvent.change(field, { target: { value: '[1]' } });
    expect(screen.getByText('1 / 2')).toBeInTheDocument();
    await user.keyboard('{Enter}');
    expect(screen.getByText('2 / 2')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Next match' }));
    expect(screen.getByText('1 / 2')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Close search' }));
    expect(screen.getByRole('textbox')).toHaveFocus();
    expect(findOffsets('*a.* A.*', 'a.*')).toEqual([1, 5]);
  });

  it('previews the latest controlled Markdown without rendering raw HTML', async () => {
    const user = userEvent.setup();
    const { rerender } = render(
      <TextEditor language="markdown" value="# First" />,
    );
    rerender(
      <TextEditor
        language="markdown"
        value={'# Runbook\n\n<script>bad()</script>'}
      />,
    );
    await user.click(screen.getByRole('button', { name: 'Preview' }));
    expect(screen.getByRole('heading', { name: 'Runbook' })).toBeVisible();
    expect(document.querySelector('script')).toBeNull();
  });

  it('reports conversion failures instead of crashing on circular aliases', () => {
    expect(analyzeYaml('a: &a [*a]').issue).toBeTruthy();
  });
});
