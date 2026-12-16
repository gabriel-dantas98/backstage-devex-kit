import { useMemo, useState, type ReactNode } from 'react';
import {
  parsePatch,
  splitRows,
  type ChangeCount,
  type DiffFile,
  type DiffLine,
  type DiffRow,
} from './diff';
import './changes.css';

export { type DiffFile } from './diff';
export { samplePullRequest } from './sample';

export interface PullRequest {
  repository: string;
  number: number;
  title: string;
  state: 'open' | 'draft' | 'merged' | 'closed';
  author: string;
  source: string;
  target: string;
  description?: string;
  checks?: readonly {
    name: string;
    status: 'passed' | 'failed' | 'running' | 'pending';
    detail?: string;
  }[];
  files: readonly DiffFile[];
}

export interface PullRequestPreviewProps {
  pullRequest: PullRequest;
  renderDescription?: (text: string) => ReactNode;
}

type Mode = 'unified' | 'split';
export interface DiffViewerProps {
  files: readonly DiffFile[];
  defaultMode?: Mode;
}

const symbols = {
  pull: 'M5 6v12M3 5a2 2 0 1 0 4 0a2 2 0 1 0-4 0M3 19a2 2 0 1 0 4 0a2 2 0 1 0-4 0M17 19a2 2 0 1 0 4 0a2 2 0 1 0-4 0M19 17V9a4 4 0 0 0-4-4h-4m3-3-3 3 3 3',
  file: 'M6 2h8l5 5v15H5V2h1m8 0v6h5M9 13h6m-6 4h4',
  chevron: 'm9 6 6 6-6 6',
  passed: 'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0ZM8 12l3 3 5-6',
  failed: 'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0ZM9 9l6 6m0-6-6 6',
  pending: 'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0ZM8 12h8',
  running: 'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0ZM12 7v5l3 2',
};
const Glyph = ({ name }: { name: keyof typeof symbols }) => (
  <svg
    width="16"
    height="16"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.8"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <path d={symbols[name]} />
  </svg>
);

const Counts = ({ additions, deletions }: ChangeCount) => (
  <span className="dx-pr-counts">
    <span className="dx-pr-plus">+{additions}</span>
    <span className="dx-pr-minus">−{deletions}</span>
  </span>
);

function CodeLine({
  line,
  side,
}: {
  line?: DiffLine;
  side?: 'left' | 'right';
}) {
  if (!line) return <div className="dx-pr-blank" aria-hidden="true" />;
  if (line.kind === 'header' || line.kind === 'note') {
    return <code className="dx-pr-range">{line.text}</code>;
  }
  const sign = { added: '+', removed: '-', context: ' ' }[line.kind];
  return (
    <div className="dx-pr-line" data-kind={line.kind}>
      {side !== 'right' && <span className="dx-pr-number">{line.before}</span>}
      {side !== 'left' && <span className="dx-pr-number">{line.after}</span>}
      <span className="dx-pr-sign">{sign}</span>
      <code>{line.text}</code>
    </div>
  );
}

const PAGE_LINES = 300;

function Patch({ lines, mode }: { lines: DiffLine[]; mode: Mode }) {
  const [limit, setLimit] = useState(PAGE_LINES);
  const nextPageSize = Math.min(PAGE_LINES, lines.length - limit);
  const rows: DiffRow[] =
    mode === 'split'
      ? splitRows(lines.slice(0, limit))
      : lines.slice(0, limit).map(full => ({ full }));
  return (
    <>
      <div className="dx-pr-patch" data-mode={mode}>
        {mode === 'split' && (
          <div className="dx-pr-columns">
            <span>Before</span>
            <span>After</span>
          </div>
        )}
        {rows.map((row, i) =>
          'full' in row ? (
            <CodeLine key={i} line={row.full} />
          ) : (
            <div className="dx-pr-columns" key={i}>
              <CodeLine line={row.left} side="left" />
              <CodeLine line={row.right} side="right" />
            </div>
          ),
        )}
      </div>
      {nextPageSize > 0 && (
        <button
          className="dx-pr-more"
          type="button"
          onClick={() => setLimit(n => n + PAGE_LINES)}
        >
          Show {nextPageSize} more {nextPageSize === 1 ? 'line' : 'lines'}
        </button>
      )}
    </>
  );
}

function useChanges(files: readonly DiffFile[]) {
  return useMemo(() => {
    const patches = files.map(file => ({
      path: file.path,
      ...parsePatch(file.patch),
    }));
    const totals = patches.reduce(
      (sum, p) => ({
        additions: sum.additions + p.additions,
        deletions: sum.deletions + p.deletions,
      }),
      { additions: 0, deletions: 0 },
    );
    return { patches, totals };
  }, [files]);
}

function FilePatch({
  patch,
  mode,
}: {
  patch: ReturnType<typeof useChanges>['patches'][number];
  mode: Mode;
}) {
  const [open, setOpen] = useState(true);
  return (
    <div className="dx-pr-file">
      <button
        type="button"
        aria-expanded={open}
        className="dx-pr-path"
        onClick={() => setOpen(prev => !prev)}
      >
        <Glyph name="chevron" />
        <Glyph name="file" />
        <code>{patch.path}</code>
        {patch.lines.length > 0 && <Counts {...patch} />}
      </button>
      {open &&
        (patch.lines.length ? (
          <Patch lines={patch.lines} mode={mode} />
        ) : (
          <p className="dx-pr-empty">No text patch available.</p>
        ))}
    </div>
  );
}

function FileList({
  changes,
  defaultMode = 'unified',
}: {
  changes: ReturnType<typeof useChanges>;
  defaultMode?: Mode;
}) {
  const [mode, setMode] = useState(defaultMode);
  const { patches, totals } = changes;
  if (!patches.length) return <p className="dx-pr-empty">No changed files.</p>;
  return (
    <div className="dx-pr-files">
      <div className="dx-pr-toolbar">
        <strong>
          {patches.length} {patches.length === 1 ? 'file' : 'files'} changed
        </strong>
        <Counts {...totals} />
        <div className="dx-pr-switch" role="group" aria-label="Diff layout">
          <button
            type="button"
            aria-pressed={mode === 'unified'}
            onClick={() => setMode('unified')}
          >
            Unified
          </button>
          <button
            type="button"
            aria-pressed={mode === 'split'}
            onClick={() => setMode('split')}
          >
            Split
          </button>
        </div>
      </div>
      {patches.map(patch => (
        <FilePatch key={patch.path} patch={patch} mode={mode} />
      ))}
    </div>
  );
}

export function DiffViewer({ files, defaultMode }: DiffViewerProps) {
  const changes = useChanges(files);
  return (
    <div className="dx-pr">
      <FileList changes={changes} defaultMode={defaultMode} />
    </div>
  );
}

export function PullRequestPreview({
  pullRequest: pr,
  renderDescription = text => <p>{text}</p>,
}: PullRequestPreviewProps) {
  const [showFiles, setShowFiles] = useState(false);
  const changes = useChanges(pr.files);
  const checks = pr.checks ?? [];
  return (
    <article
      className="dx-pr dx-pr-review"
      aria-label={`Pull request #${pr.number}`}
    >
      <header className="dx-pr-head">
        <div className="dx-pr-meta">
          <span className="dx-pr-state" data-state={pr.state}>
            <Glyph name="pull" />
            {pr.state}
          </span>
          <span>{pr.repository}</span>
        </div>
        <h3>
          {pr.title} <span>#{pr.number}</span>
        </h3>
        <div className="dx-pr-meta">
          <strong>{pr.author}</strong>
          <code>{pr.source}</code>
          <span aria-label="into">→</span>
          <code>{pr.target}</code>
        </div>
      </header>
      <div className="dx-pr-tabs" role="group" aria-label="Pull request view">
        <button
          type="button"
          aria-pressed={!showFiles}
          onClick={() => setShowFiles(false)}
        >
          Overview
        </button>
        <button
          type="button"
          aria-pressed={showFiles}
          onClick={() => setShowFiles(true)}
        >
          Files changed <span>{pr.files.length}</span>
        </button>
        <Counts {...changes.totals} />
      </div>
      {showFiles ? (
        <FileList changes={changes} />
      ) : (
        <div className="dx-pr-overview">
          {pr.description && renderDescription(pr.description)}
          {checks.length ? (
            <>
              <strong>
                {checks.filter(c => c.status === 'passed').length} of{' '}
                {checks.length} checks passed
              </strong>
              <ul>
                {checks.map(check => (
                  <li key={check.name}>
                    <Glyph name={check.status} />
                    <span>{check.name}</span>
                    {check.detail && <small>{check.detail}</small>}
                    <span className="dx-pr-result" data-state={check.status}>
                      {check.status}
                    </span>
                  </li>
                ))}
              </ul>
            </>
          ) : (
            <span>No checks reported.</span>
          )}
        </div>
      )}
    </article>
  );
}
