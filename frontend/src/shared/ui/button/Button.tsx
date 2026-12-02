import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { Spinner } from '../spinner/Spinner';
import styles from './Button.module.css';

type ButtonVariant = 'primary' | 'secondary' | 'ghost';

export type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: ButtonVariant;
  fullWidth?: boolean;
  /** Shows a spinner, disables the button and sets aria-busy (prevents double submits). */
  loading?: boolean;
  loadingText?: string;
  children: ReactNode;
};

export function Button({
  variant = 'primary',
  fullWidth = false,
  loading = false,
  loadingText,
  className,
  type = 'button',
  disabled,
  children,
  ...rest
}: ButtonProps) {
  const classes = [styles.button, styles[variant], fullWidth && styles.fullWidth, className]
    .filter(Boolean)
    .join(' ');

  return (
    <button
      type={type}
      className={classes}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      {...rest}
    >
      {loading && <Spinner />}
      <span className={styles.label}>{loading && loadingText ? loadingText : children}</span>
    </button>
  );
}
