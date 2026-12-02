import type { InputHTMLAttributes, ReactNode, Ref } from 'react';
import styles from './Input.module.css';

export type InputProps = InputHTMLAttributes<HTMLInputElement> & {
  ref?: Ref<HTMLInputElement>;
  /** Decorative leading icon (e.g. a lucide icon). Hidden from assistive tech. */
  icon?: ReactNode;
};

export function Input({ className, ref, icon, ...rest }: InputProps) {
  const classes = [styles.input, icon && styles.withIcon, className].filter(Boolean).join(' ');
  return (
    <span className={styles.wrapper}>
      {icon && (
        <span className={styles.icon} aria-hidden="true">
          {icon}
        </span>
      )}
      <input ref={ref} className={classes} {...rest} />
    </span>
  );
}
