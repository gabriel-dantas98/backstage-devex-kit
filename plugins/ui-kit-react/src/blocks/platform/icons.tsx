/** Drawn on a 24-unit grid, from 2 to 22 with rounded joins and caps. */
const paths = {
  grid: 'M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z',
  layers: 'M2 7l10-5 10 5-10 5z M2 12l10 5 10-5 M2 17l10 5 10-5',
  box: 'M3 7l9-5 9 5v10l-9 5-9-5z M3 7l9 5 9-5 M12 12v10 M8 4.2l9 5V13',
  server:
    'M5 3h14q2 0 2 2v4q0 2-2 2H5q-2 0-2-2V5q0-2 2-2z M5 13h14q2 0 2 2v4q0 2-2 2H5q-2 0-2-2v-4q0-2 2-2z M7 7h.2 M7 17h.2 M14 7h3 M14 17h3',
  database:
    'M4 6c0-4.4 16-4.4 16 0S4 10.4 4 6v12c0 4.4 16 4.4 16 0V6 M4 12c0 4.4 16 4.4 16 0',
  cloud:
    'M7 19a5 5 0 0 1-1-9.9A6.5 6.5 0 0 1 18.8 10 4.6 4.6 0 0 1 18 19z M19 10h-2',
  terminal:
    'M4 4h16q2 0 2 2v12q0 2-2 2H4q-2 0-2-2V6q0-2 2-2z M6 9l3 3-3 3 M12 15h5',
  code: 'M7 7l-5 5 5 5 M17 7l5 5-5 5 M14 4l-4 16',
  file: 'M5 2h9l5 5v15H5z M14 2v6h5 M9 13h6 M9 17h4',
  yaml: 'M5 2h9l5 5v15H5z M14 2v6h5 M8 11h3 M11 14h5 M11 17h5',
  logs: 'M3 5l3 2-3 2 M10 7h11 M3 13h2 M9 13h9 M3 19h2 M9 19h12',
  chart: 'M3 3v18h18 M8 16v-5 M13 16V4 M18 16V8',
  activity: 'M2 13h5l3-10 4 18 3-11 2 3h3',
  'git-branch':
    'M6 3v13 M6 16a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5 M18 8a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5 M18 8c0 8-12 2-12 8',
  'pull-request':
    'M5 8a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5v8a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5 M19 16a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5V9q0-3-3-3h-5m3-3-3 3 3 3',
  diff: 'M3 3h18v18H3z M12 3v18 M5 12h5 M14 12h5 M16.5 9.5v5',
  pipeline:
    'M6 3a3 3 0 1 0 0 6 3 3 0 1 0 0-6 M18 15a3 3 0 1 0 0 6 3 3 0 1 0 0-6 M9 6h1q2 0 2 2v8q0 2 2 2h1',
  network: 'M9 2h6v6H9z M2 16h6v6H2z M16 16h6v6h-6z M12 8v4 M5 16v-4h14v4',
  deploy:
    'M6 13C9 6 15 3 21 3c0 6-3 12-10 15z M6 13H2l3-5 5-1 M11 18v4l5-3 1-5 M3 21l4-4 M15 8a1.2 1.2 0 1 0 0 2.4A1.2 1.2 0 1 0 15 8',
  bot: 'M12 2v5 M10 2h4 M7 7h10q3 0 3 3v7q0 3-3 3H7q-3 0-3-3v-7q0-3 3-3z M2 12v3 M22 12v3 M9 12v3 M15 12v3',
  palette:
    'M12 2c6 0 10 4 10 9s-6 3-8 5c-2 2 3 6-2 6A10 10 0 0 1 12 2z M7 10h.5 M11 6.8h.5 M16 8h.5 M7.5 15h.5',
  search: 'M18 10.5a7.5 7.5 0 1 1-15 0 7.5 7.5 0 1 1 15 0z M16 16l5 5',
  copy: 'M10 8h9q2 0 2 2v9q0 2-2 2h-9q-2 0-2-2v-9q0-2 2-2z M15 5V4q0-1-1-1H5Q3 3 3 5v9q0 1 1 1h1',
  check: 'M4 12l5 5L20 6',
  'arrow-up-right': 'M5 19 19 5 M7 5h12v12',
  'chevron-right': 'M9 5l7 7-7 7',
  'chevron-down': 'M5 9l7 7 7-7',
  plus: 'M12 4v16 M4 12h16',
  minus: 'M4 12h16',
  close: 'M5 5l14 14 M19 5 5 19',
  info: 'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0z M10 11h2v6 M10 17h4 M12 7h.1',
  warning: 'M10.5 4q1.5-2.5 3 0l8.5 15q1 2-1 2H3q-2 0-1-2z M12 9v4 M12 17h.1',
  settings:
    'M3 6h10 M17 6h4 M15 4a2 2 0 1 0 0 4 2 2 0 1 0 0-4 M3 12h2 M9 12h12 M7 10a2 2 0 1 0 0 4 2 2 0 1 0 0-4 M3 18h10 M17 18h4 M15 16a2 2 0 1 0 0 4 2 2 0 1 0 0-4',
  filter: 'M3 4h18v2l-7 8v5l-4 2v-7L3 6z',
  clock: 'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0z M12 6v6l4 2',
  keyboard:
    'M4 5h16q2 0 2 2v10q0 2-2 2H4q-2 0-2-2V7q0-2 2-2z M6 9h.1 M10 9h.1 M14 9h.1 M18 9h.1 M6 12h.1 M10 12h.1 M14 12h.1 M18 12h.1 M8 15h8',
  sparkles: 'M10 5q1 8 8 9-7 1-8 8-1-7-8-8 7-1 8-9z M18 2v6 M15 5h6',
  eye: 'M2 12c6-10 14-10 20 0-6 10-14 10-20 0z M15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
  book: 'M12 6Q8 3 2 4v15q6-1 10 2 4-3 10-2V4q-6-1-10 2v15',
  users:
    'M8 4a4 4 0 1 1 0 8 4 4 0 1 1 0-8 M2 21v-1q0-5 6-5t6 5v1 M16 4a4 4 0 0 1 0 8 M17 15q5 0 5 5v1',
  shield: 'M12 2l8 3v6q0 7-8 11-8-4-8-11V5z M8 12l3 3 5-6',
  bolt: 'M14 2 4 14h7l-1 8 10-12h-7z',
  refresh: 'M21 11A9 9 0 1 0 19 18 M21 4v7h-7',
  globe:
    'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0 M12 2q-9 10 0 20 9-10 0-20 M2 12h20',
  link: 'M9 8l4-4a5 5 0 0 1 7 7l-4 4 M15 16l-4 4a5 5 0 0 1-7-7l4-4 M8 16l8-8',
  play: 'M6 3l15 9-15 9z',
  pause: 'M6 4h4v16H6z M14 4h4v16h-4z',
  bell: 'M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M10 21h4',
  columns: 'M3 4h18v16H3z M12 4v16',
  folder: 'M3 4h6l3 3h9q1 0 1 1v11q0 1-1 1H3q-1 0-1-1V5q0-1 1-1z',
};
export type PlatformIconName = keyof typeof paths;
export const iconNames = Object.keys(paths) as PlatformIconName[];

export function PlatformIcon({
  name,
  size = 18,
  label,
}: {
  name: PlatformIconName;
  size?: number;
  label?: string;
}) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      stroke="currentColor"
      strokeWidth="1.8"
      fill="none"
      strokeLinecap="round"
      strokeLinejoin="round"
      role={label ? 'img' : undefined}
      aria-hidden={label ? undefined : true}
      aria-label={label}
      style={{ flexShrink: 0, verticalAlign: 'middle' }}
    >
      <path d={paths[name]} />
    </svg>
  );
}
