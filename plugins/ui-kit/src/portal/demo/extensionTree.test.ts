import { extensionTree, type Extension } from './extensionTree';

const node = (id: string, parent?: string, input?: string): Extension => ({
  id,
  parent,
  input,
  plugin: 'example',
  state: 'Active',
});
const nodes = [
  node('orphan', 'missing'),
  node('app'),
  node('router', 'app'),
  ...['home', 'docs', 'catalog', 'search'].map(id =>
    node(id, 'router', 'pages'),
  ),
  node('theme', 'router', 'themes'),
];

it('groups by input and keeps detached roots disconnected', () => {
  const tree = extensionTree(nodes, 'app', '', new Set());
  expect(tree.groups).toHaveLength(1);
  expect(tree.cards.find(card => card.key === tree.groups[0])?.groupSize).toBe(
    4,
  );
  expect(tree.links.some(link => link.to === 'orphan')).toBe(false);
  expect(
    tree.links.some(link => link.to === 'theme' && link.from === 'router'),
  ).toBe(true);
  const expanded = extensionTree(nodes, 'app', '', new Set(tree.groups));
  expect(expanded.cards.filter(card => card.extension)).toHaveLength(
    nodes.length,
  );
  expect(expanded.links).toHaveLength(expanded.cards.length - 2);
});
it('reveals just the path to a match even when its group is collapsed', () => {
  const result = extensionTree(nodes, 'app', ' DOCS ', new Set());
  expect(result.cards.map(card => card.label)).toEqual([
    'app',
    'router',
    'pages',
    'docs',
  ]);
  expect(extensionTree(nodes, 'app', 'absent', new Set()).cards).toEqual([]);
});
