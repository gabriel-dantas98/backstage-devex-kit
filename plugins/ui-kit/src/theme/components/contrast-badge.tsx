import type { ContrastPair } from '../contrast';
import '../theme-controls.css';

export interface ContrastBadgeProps {
  pair: ContrastPair;
  testId?: string;
}

export const ContrastBadge = ({ pair, testId }: ContrastBadgeProps) => (
  <span
    className="devex-contrast"
    data-level={pair.level}
    data-testid={testId ?? `contrast-${pair.id}`}
  >
    <span className="devex-contrast-ratio">{pair.ratio.toFixed(2)}:1</span>
    <span>{pair.label}</span>
  </span>
);
