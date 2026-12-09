import { useState, type ReactNode } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { nodeText } from './node-text';
import { sanitizeHref } from './sanitize-href';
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

export interface MarkdownViewProps {
  markdown: string;
}

/** GFM markdown. Raw HTML is skipped. Links are http(s) or mailto only. */
export const MarkdownView = ({ markdown }: MarkdownViewProps) => (
  <div className="dk-md">
    <ReactMarkdown
      skipHtml
      remarkPlugins={[remarkGfm]}
      urlTransform={transformUrl}
      components={{
        a: ({ href, children }) => (
          <MarkdownLink href={href}>{children}</MarkdownLink>
        ),
        pre: ({ children }) => <CodeBlock>{children}</CodeBlock>,
        input: ({ type, checked }) =>
          type === 'checkbox' ? <TaskBox checked={Boolean(checked)} /> : null,
        table: ({ children }) => (
          <div
            className="dk-table-scroll"
            // eslint-disable-next-line jsx-a11y/no-noninteractive-tabindex
            tabIndex={0}
            role="region"
            aria-label="Table"
          >
            <table>{children}</table>
          </div>
        ),
      }}
    >
      {markdown}
    </ReactMarkdown>
  </div>
);
