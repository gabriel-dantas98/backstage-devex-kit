import type { ContrastPair } from '../contrast';
import '../theme-controls.css';

export interface ContrastBadgeProps {
  pair: ContrastPair;
  testId?: string;
}

const LEVEL_TEXT = {
  pass: 'Pass',
  warn: 'Warn',
  fail: 'Fail',
} as const;

export const ContrastBadge = ({ pair, testId }: ContrastBadgeProps) => (
  <span
    className="devex-contrast"
    data-level={pair.level}
    data-testid={testId ?? `contrast-${pair.id}`}
  >
    <span className="devex-contrast-level">{LEVEL_TEXT[pair.level]}</span>
    <span className="devex-contrast-ratio">{pair.ratio.toFixed(2)}:1</span>
    <span>{pair.label}</span>
  </span>
);
