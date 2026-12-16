import { useState, type ReactNode } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { nodeText } from './node-text';
import { sanitizeHref, sanitizeMediaSrc } from './sanitize-href';
import './markdown-view.css';

const transformUrl = (url: string): string => sanitizeHref(url) ?? '';

const MarkdownLink = ({
  href,
  children,
}: {
  href?: string;
  children?: ReactNode;
}) => {
  const safe = sanitizeHref(href);
  if (!safe) return <span>{children}</span>;
  const external = safe.startsWith('http:') || safe.startsWith('https:');
  return (
    <a
      href={safe}
      rel="noopener noreferrer"
      {...(external ? { target: '_blank' } : {})}
    >
      {children}
    </a>
  );
};

const CodeBlock = ({ children }: { children?: ReactNode }) => {
  const [copied, setCopied] = useState(false);
  const value = nodeText(children).replace(/\n$/, '');
  return (
    <div className="dk-code">
      <button
        type="button"
        className="dk-copy"
        aria-label={copied ? 'Copied code' : 'Copy code'}
        onClick={() => {
          const clipboard = navigator.clipboard;
          if (!clipboard?.writeText) return;
          clipboard
            .writeText(value)
            .then(() => setCopied(true))
            .catch(() => setCopied(false));
        }}
      >
        {copied ? 'Copied' : 'Copy'}
      </button>
      <pre>{children}</pre>
    </div>
  );
};

const TaskBox = ({ checked }: { checked?: boolean }) => (
  <input
    type="checkbox"
    checked={Boolean(checked)}
    disabled
    readOnly
    aria-label={checked ? 'Completed' : 'Incomplete'}
  />
);

const MarkdownImage = ({ src, alt }: { src?: string; alt?: string }) => {
  const safe = sanitizeMediaSrc(src);
  if (!safe) return null;
  return <img src={safe} alt={alt ?? ''} />;
};

export interface MarkdownViewProps {
  markdown: string;
  /** Disable remote image loads in untrusted descriptions. */
  allowImages?: boolean;
}

/** Cap before react-markdown. Longer input is sliced and marked truncated. */
export const MAX_MARKDOWN_CHARS = 100_000;

/** GFM markdown. Raw HTML is skipped. Links are http(s) or mailto only. */
export const MarkdownView = ({
  markdown,
  allowImages = true,
}: MarkdownViewProps) => {
  const truncated = markdown.length > MAX_MARKDOWN_CHARS;
  const source = truncated ? markdown.slice(0, MAX_MARKDOWN_CHARS) : markdown;
  return (
    <div className="dk-md">
      <ReactMarkdown
        skipHtml
        remarkPlugins={[remarkGfm]}
        urlTransform={transformUrl}
        components={{
          a: ({ href, children }) => (
            <MarkdownLink href={href}>{children}</MarkdownLink>
          ),
          img: ({ src, alt }) =>
            allowImages ? (
              <MarkdownImage
                src={typeof src === 'string' ? src : undefined}
                alt={alt}
              />
            ) : (
              <span>{alt}</span>
            ),
          pre: ({ children }) => <CodeBlock>{children}</CodeBlock>,
          input: ({ type, checked }) =>
            type === 'checkbox' ? <TaskBox checked={Boolean(checked)} /> : null,
          table: ({ children }) => (
            <div className="dk-table-scroll" role="region" aria-label="Table">
              <table>{children}</table>
            </div>
          ),
        }}
      >
        {source}
      </ReactMarkdown>
      {truncated ? (
        <p className="dk-fallback" role="note">
          Markdown truncated
        </p>
      ) : null}
    </div>
  );
};
