import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { MarkdownView } from '../markdown/markdown-view';
import { analyzeYaml, findOffsets, type Token } from './syntax';
import './code-editor.css';

export interface TextEditorProps {
  language?: 'yaml' | 'markdown' | 'text';
  filename?: string;
  value?: string;
  defaultValue?: string;
  onChange?: (value: string) => void;
  readOnly?: boolean;
}

export interface YamlViewerProps {
  value: string;
  filename?: string;
}

const filenames = {
  yaml: 'manifest.yaml',
  markdown: 'README.md',
  text: 'notes.txt',
};

function highlight(
  text: string,
  tokens: Token[],
  match: number | undefined,
  length: number,
) {
  const nodes: ReactNode[] = [];
  let offset = 0;

  // Split the active search hit at token boundaries. No markup from the
  // document is ever inserted as HTML, even for partially typed documents.
  const append = (end: number, kind?: Token['kind']) => {
    if (end <= offset) return;
    const start = offset;
    offset = end;
    const hitStart = Math.max(start, match ?? end);
    const hitEnd = Math.min(end, (match ?? end) + length);
    if (hitStart < hitEnd) {
      nodes.push(
        <span data-token={kind} key={start}>
          {text.slice(start, hitStart)}
          <mark>{text.slice(hitStart, hitEnd)}</mark>
          {text.slice(hitEnd, end)}
        </span>,
      );
    } else {
      nodes.push(
        <span data-token={kind} key={start}>
          {text.slice(start, end)}
        </span>,
      );
    }
  };
  for (const token of tokens) {
    append(token.start);
    append(token.end, token.kind);
  }
  append(text.length);
  return nodes;
}

export const TextEditor = ({
  language = 'text',
  filename = filenames[language],
  value,
  defaultValue = '',
  onChange,
  readOnly = false,
}: TextEditorProps) => {
  const [local, setLocal] = useState(defaultValue);
  const source = value ?? local;
  const [showPreview, setPreview] = useState(false);
  const [finding, setFinding] = useState(false);
  const [query, setQuery] = useState('');
  const [index, setIndex] = useState(0);
  const [copy, setCopy] = useState('Copy');
  const [position, setPosition] = useState(0);
  const textarea = useRef<HTMLTextAreaElement>(null);
  const paint = useRef<HTMLPreElement>(null);
  const gutter = useRef<HTMLPreElement>(null);
  const search = useRef<HTMLInputElement>(null);

  const yaml = useMemo(
    () => (language === 'yaml' ? analyzeYaml(source) : undefined),
    [language, source],
  );
  const markdownPreview = showPreview && language === 'markdown';
  const jsonPreview = showPreview && yaml?.json !== undefined;
  const text = (jsonPreview ? yaml?.json : undefined) ?? source;
  const locked = readOnly || jsonPreview;
  const lineNumbers = useMemo(
    () => text.split('\n').map((_, n) => n + 1),
    [text],
  );
  const beforeCaret = text.slice(0, position);
  const line = beforeCaret.split('\n').length;
  const column = beforeCaret.length - beforeCaret.lastIndexOf('\n');

  const hits = useMemo(
    () => findOffsets(text, finding ? query : ''),
    [text, finding, query],
  );
  const current = hits.length ? index % hits.length : 0;
  const match = hits[current];
  const painted = useMemo(
    () =>
      highlight(
        text,
        jsonPreview ? [] : yaml?.tokens ?? [],
        match,
        query.length,
      ),
    [text, jsonPreview, yaml, match, query],
  );

  const syncScroll = () => {
    const input = textarea.current;
    if (!input || !paint.current || !gutter.current) return;
    paint.current.style.transform = `translate(${-input.scrollLeft}px, ${-input.scrollTop}px)`;
    gutter.current.style.transform = `translateY(${-input.scrollTop}px)`;
  };

  useEffect(() => {
    if (finding) search.current?.focus();
  }, [finding]);

  useEffect(() => {
    const hit = paint.current?.querySelector('mark');
    const input = textarea.current;
    if (!input) return;
    if (hit) {
      input.scrollTop = hit.offsetTop - input.clientHeight / 2;
      input.scrollLeft = hit.offsetLeft - input.clientWidth / 3;
    }
    syncScroll();
  }, [text, match, markdownPreview]);

  useEffect(() => {
    if (copy === 'Copy') return undefined;
    const timer = window.setTimeout(() => setCopy('Copy'), 1800);
    return () => window.clearTimeout(timer);
  }, [copy]);

  const copyText = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setCopy('Copied');
    } catch {
      setCopy('Copy failed');
    }
  };

  const closeSearch = () => {
    setFinding(false);
    textarea.current?.focus();
  };
  const step = (delta: number) => {
    if (hits.length) setIndex((current + delta + hits.length) % hits.length);
  };

  return (
    <section className="dk-editor" aria-label={filename}>
      <div className="dk-editor-head">
        <span className="dk-editor-file" title={filename}>
          <svg
            width="16"
            height="16"
            viewBox="0 0 16 16"
            stroke="currentColor"
            strokeWidth="1.3"
            fill="none"
            aria-hidden="true"
          >
            <path d="M9 1.5H3v13h10v-9L9 1.5Zm0 0v4h4M5 8h6m-6 3h4" />
          </svg>
          <span>{filename}</span>
        </span>
        <div className="dk-editor-actions">
          {language !== 'text' && (
            <button
              type="button"
              aria-pressed={markdownPreview || jsonPreview}
              disabled={!!yaml?.issue}
              onClick={() => {
                setPreview(!showPreview);
                setFinding(false);
                setPosition(0);
              }}
            >
              {language === 'yaml' ? 'JSON' : 'Preview'}
            </button>
          )}
          {!markdownPreview && (
            <button
              type="button"
              aria-expanded={finding}
              onClick={() => {
                if (finding) closeSearch();
                else setFinding(true);
              }}
            >
              Find
            </button>
          )}
          <button
            type="button"
            onClick={() => {
              void copyText();
            }}
            aria-live="polite"
          >
            {copy}
          </button>
        </div>
      </div>
      {finding && (
        <div className="dk-editor-find">
          <input
            ref={search}
            aria-label="Find in document"
            placeholder="Find in document"
            value={query}
            onChange={event => {
              setQuery(event.target.value);
              setIndex(0);
            }}
            onKeyDown={event => {
              if (event.key === 'Escape') {
                event.stopPropagation();
                closeSearch();
              }
              if (event.key === 'Enter') {
                event.preventDefault();
                step(event.shiftKey ? -1 : 1);
              }
            }}
          />
          <span role="status">
            {hits.length ? `${current + 1} / ${hits.length}` : '0 / 0'}
          </span>
          <button
            type="button"
            aria-label="Previous match"
            disabled={!hits.length}
            onClick={() => step(-1)}
          >
            ↑
          </button>
          <button
            type="button"
            aria-label="Next match"
            disabled={!hits.length}
            onClick={() => step(1)}
          >
            ↓
          </button>
          <button type="button" aria-label="Close search" onClick={closeSearch}>
            ×
          </button>
        </div>
      )}
      {markdownPreview ? (
        <div className="dk-editor-preview">
          <MarkdownView markdown={source} />
        </div>
      ) : (
        <div className="dk-editor-body">
          <div className="dk-editor-gutter" aria-hidden="true">
            <pre ref={gutter}>{lineNumbers.join('\n')}</pre>
          </div>
          <div className="dk-editor-content">
            <pre ref={paint} aria-hidden="true">
              {painted}
            </pre>
            <textarea
              ref={textarea}
              aria-label={jsonPreview ? 'JSON preview' : filename}
              readOnly={locked}
              value={text}
              spellCheck={false}
              wrap="off"
              autoCapitalize="off"
              autoCorrect="off"
              onScroll={syncScroll}
              onSelect={event =>
                setPosition(event.currentTarget.selectionStart)
              }
              onKeyDown={event => {
                if (
                  (event.metaKey || event.ctrlKey) &&
                  event.key.toLowerCase() === 'f'
                ) {
                  event.preventDefault();
                  setFinding(true);
                  search.current?.focus();
                }
              }}
              onChange={event => {
                if (locked) return;
                const next = event.target.value;
                if (value === undefined) setLocal(next);
                onChange?.(next);
                setIndex(0);
              }}
            />
          </div>
        </div>
      )}
      <div className="dk-editor-footer">
        {yaml ? (
          <span
            role="status"
            className="dk-editor-validation"
            data-error={Boolean(yaml.issue)}
          >
            {yaml.issue ?? 'Valid YAML'}
          </span>
        ) : (
          <span>{language === 'markdown' ? 'Markdown' : 'Plain text'}</span>
        )}
        <span>
          {lineNumbers.length} {lineNumbers.length === 1 ? 'line' : 'lines'}
        </span>
        {!markdownPreview && (
          <span>{locked ? 'Read only' : `Ln ${line}, Col ${column}`}</span>
        )}
      </div>
    </section>
  );
};

export const YamlViewer = (props: YamlViewerProps) => (
  <TextEditor {...props} language="yaml" readOnly />
);
