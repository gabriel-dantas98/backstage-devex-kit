import type { PlatformIconName } from '@devex-kit/backstage-plugin-ui-kit-react';

export const kinds = new Map<string, [string, PlatformIconName]>([
  ['component', ['Components', 'box']],
  ['api', ['APIs', 'code']],
  ['system', ['Systems', 'layers']],
  ['resource', ['Resources', 'database']],
  ['domain', ['Domains', 'globe']],
  ['group', ['Groups', 'users']],
  ['user', ['Users', 'users']],
  ['template', ['Templates', 'file']],
  ['location', ['Locations', 'folder']],
]);
