export const guestGroup = '/catalog/default/group/team-payments';
export const comparisons = [
  ['Search', '/search', undefined, 'search'],
  ['Home', '/home', undefined, 'grid'],
  ['Catalog', '/catalog', undefined, 'layers'],
  ['My Group', guestGroup, '/catalog/default/Group/team-a', 'users'],
  ['APIs', '/api-docs', undefined, 'code'],
  ['Docs', '/docs', undefined, 'book'],
  ['Create', '/create', undefined, 'plus'],
  ['Explore', '/explore', undefined, 'globe'],
  ['Tech Radar', '/tech-radar', undefined, 'activity'],
  ['Visualizer', '/visualizer', undefined, 'network'],
  ['Notifications', '/notifications', undefined, 'bell'],
  ['Settings', '/settings', undefined, 'settings'],
] as const;
