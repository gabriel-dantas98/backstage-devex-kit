import type { SVGProps } from 'react';

const base = {
  width: 16,
  height: 16,
  viewBox: '0 0 16 16',
  fill: 'none',
  'aria-hidden': true,
} as const;

const stroke = {
  stroke: 'currentColor',
  strokeWidth: 1.5,
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
} as const;

const Svg = (props: SVGProps<SVGSVGElement>) => <svg {...base} {...props} />;

export const IconPlus = () => (
  <Svg>
    <path {...stroke} d="M8 3.5v9M3.5 8h9" />
  </Svg>
);

export const IconArrowUp = () => (
  <Svg>
    <path {...stroke} d="M8 12.5V3.5M4.5 7 8 3.5 11.5 7" />
  </Svg>
);

export const IconClose = () => (
  <Svg>
    <path {...stroke} d="M4 4l8 8M12 4l-8 8" />
  </Svg>
);

export const IconChevron = () => (
  <Svg width={12} height={12} viewBox="0 0 12 12">
    <path {...stroke} d="M3 4.5 6 7.5 9 4.5" />
  </Svg>
);

export const IconFile = () => (
  <Svg>
    <path
      {...stroke}
      d="M4 2.5h5L12 5.5V13a.5.5 0 0 1-.5.5h-7A.5.5 0 0 1 4 13V3a.5.5 0 0 1 .5-.5Z"
    />
    <path {...stroke} d="M9 2.5V5.5H12" />
  </Svg>
);
