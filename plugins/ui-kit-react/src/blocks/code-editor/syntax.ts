import { LineCounter, parseAllDocuments, visit } from 'yaml';

export interface Token {
  start: number;
  end: number;
  kind: 'key' | 'literal' | 'string';
}

export interface YamlAnalysis {
  tokens: Token[];
  issue?: string;
  json?: string;
}

// The source stays editable and copyable even when analysis is too expensive.
export const ANALYSIS_LIMIT = 100_000;

export function analyzeYaml(source: string): YamlAnalysis {
  const tokens: Token[] = [];
  if (source.length > ANALYSIS_LIMIT) {
    return { tokens, issue: 'YAML analysis is limited to 100,000 characters.' };
  }

  try {
    const lineCounter = new LineCounter();
    const documents = parseAllDocuments(source, {
      lineCounter,
      prettyErrors: false,
      stringKeys: true,
    });

    if (!documents.length) return { tokens, issue: 'No YAML document' };
    for (const doc of documents) {
      const problem = doc.errors[0] ?? doc.warnings[0];
      if (problem) {
        const { line, col } = lineCounter.linePos(problem.pos[0]);
        return {
          tokens,
          issue: `Line ${line}, column ${col} · ${problem.message}`,
        };
      }
      visit(doc, {
        Scalar(key, node) {
          if (!node.range) return;
          const [start, end] = node.range;
          const scalar = typeof node.value === 'string' ? 'string' : 'literal';
          const kind = key === 'key' ? 'key' : scalar;
          tokens.push({ start, end, kind });
        },
      });
    }
    const values = documents.map(doc => doc.toJS({ maxAliasCount: 50 }));
    return {
      tokens,
      json: JSON.stringify(values.length === 1 ? values[0] : values, null, 2),
    };
  } catch (error) {
    return {
      tokens,
      issue: error instanceof Error ? error.message : 'Cannot convert to JSON',
    };
  }
}

/** Match literal input, including punctuation. Keep offsets in the original text. */
export function findOffsets(source: string, query: string): number[] {
  if (!query) return [];
  const escaped = query.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return Array.from(
    source.matchAll(new RegExp(escaped, 'gi')),
    match => match.index,
  );
}
