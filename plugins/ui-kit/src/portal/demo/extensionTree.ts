export type Extension = {
  id: string;
  plugin: string;
  state: string;
  parent?: string;
  input?: string;
  refs?: string[];
};
type Branch = {
  key: string;
  label: string;
  extension?: Extension;
  groupSize?: number;
  children: Branch[];
};

// Group only siblings on the same Backstage input. Unattached extensions
// remain separate roots and never acquire a synthetic parent.
export function extensionForest(
  nodes: Extension[],
  root: string,
  term: string,
  expanded?: Set<string>,
) {
  const inputs = new Map<string, Map<string, Extension[]>>();
  const ids = new Set(nodes.map(n => n.id));
  const groups: string[] = [];
  const query = term.trim().toLowerCase();
  for (const n of nodes) {
    if (!n.parent) continue;
    const byInput = inputs.get(n.parent) ?? new Map<string, Extension[]>();
    const input = n.input ?? 'children';
    const children = byInput.get(input) ?? [];
    children.push(n);
    byInput.set(input, children);
    inputs.set(n.parent, byInput);
  }
  function visit(n: Extension): Branch[] {
    const children: Branch[] = [];
    for (const [input, items] of inputs.get(n.id) ?? []) {
      const nested = items.flatMap(visit);
      if (!nested.length) continue;
      if (!expanded || items.length <= 3) children.push(...nested);
      else {
        const key = JSON.stringify([n.id, input]);
        groups.push(key);
        children.push({
          key,
          label: input,
          groupSize: items.length,
          children: query || expanded.has(key) ? nested : [],
        });
      }
    }
    if (query && !children.length && !n.id.toLowerCase().includes(query))
      return [];
    return [{ key: n.id, label: n.id, extension: n, children }];
  }
  const roots = nodes
    .filter(n => !n.parent || !ids.has(n.parent))
    .sort((a, b) => Number(b.id === root) - Number(a.id === root));
  const forest = roots.flatMap(visit);
  return { forest, groups };
}
export function extensionTree(
  nodes: Extension[],
  root: string,
  term: string,
  expanded: Set<string>,
) {
  const { forest, groups } = extensionForest(nodes, root, term, expanded);
  const cards: (Branch & { x: number; y: number; width: number })[] = [];
  const links: { from: string; to: string; d: string }[] = [];
  let width = 0;
  let rows = 0;
  function place(branch: Branch, x: number): number {
    const size = Math.min(
      270,
      Math.max(branch.groupSize ? 160 : 104, branch.label.length * 7.6 + 48),
    );
    const right = x + size;
    width = Math.max(width, right + 16);
    const ends = branch.children.map(child => place(child, right + 50));
    const y = ends.length
      ? (ends[0] + ends[ends.length - 1]) / 2
      : 44 + rows++ * 78;
    cards.push({ ...branch, x, y, width: size });
    ends.forEach((end, i) =>
      links.push({
        from: branch.key,
        to: branch.children[i].key,
        d: `M${right} ${y} C${right + 28} ${y},${right + 22} ${end},${
          right + 50
        } ${end}`,
      }),
    );
    return y;
  }
  forest.forEach(branch => place(branch, 16));
  return {
    cards: cards.reverse(),
    links,
    width,
    height: rows * 78 + 10,
    groups,
  };
}
