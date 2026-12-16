/** One file from a pull request. The patch may be absent for binary files. */
export interface DiffFile {
  path: string;
  patch?: string;
}

export interface DiffLine {
  kind: 'header' | 'note' | 'context' | 'added' | 'removed';
  text: string;
  before?: number;
  after?: number;
}

export interface ChangeCount {
  additions: number;
  deletions: number;
}

/** Parse unified hunks, including GitHub's headerless per-file patch format. */
export function parsePatch(patch = '') {
  const lines: DiffLine[] = [];
  let additions = 0;
  let deletions = 0;
  let before = 0;
  let after = 0;
  let inHunk = false;
  for (const raw of patch.split(/\r?\n/)) {
    const header = /^@@ -(\d+)(?:,\d+)? \+(\d+)(?:,\d+)? @@/.exec(raw);
    if (header) {
      before = Number(header[1]);
      after = Number(header[2]);
      inHunk = true;
      lines.push({ kind: 'header', text: raw });
      continue;
    }
    if (!inHunk) continue;
    const text = raw.slice(1);
    switch (raw[0]) {
      case ' ':
        lines.push({ kind: 'context', text, before: before++, after: after++ });
        break;
      case '-':
        lines.push({ kind: 'removed', text, before: before++ });
        deletions++;
        break;
      case '+':
        lines.push({ kind: 'added', text, after: after++ });
        additions++;
        break;
      case '\\':
        lines.push({ kind: 'note', text: raw });
        break;
      default:
        inHunk = false;
    }
  }
  return { lines, additions, deletions };
}

export type DiffRow =
  | { full: DiffLine }
  | { left?: DiffLine; right?: DiffLine };

/** Pair adjacent deletions and additions without shifting later context lines. */
export function splitRows(lines: readonly DiffLine[]): DiffRow[] {
  const rows: DiffRow[] = [];
  let i = 0;
  while (i < lines.length) {
    const line = lines[i];
    if (line.kind === 'context') {
      rows.push({ left: line, right: line });
      i++;
    } else if (line.kind === 'header' || line.kind === 'note') {
      rows.push({ full: line });
      i++;
    } else {
      const removed: DiffLine[] = [];
      const added: DiffLine[] = [];
      while (lines[i]?.kind === 'removed') removed.push(lines[i++]);
      while (lines[i]?.kind === 'added') added.push(lines[i++]);
      for (let j = 0; j < Math.max(removed.length, added.length); j++) {
        rows.push({ left: removed[j], right: added[j] });
      }
    }
  }
  return rows;
}
