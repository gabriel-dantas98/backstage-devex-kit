import type { ButtonHTMLAttributes } from 'react';
import '../tokens/tokens.css';
import './button.css';

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary';
}

export const Button = ({
  variant = 'secondary',
  className = '',
  ...props
}: ButtonProps) => (
  <button
    type="button"
    {...props}
    className={`dx-button ${className}`.trim()}
    data-variant={variant}
  />
);
