import type { LabelHTMLAttributes, ReactNode } from 'react';
import styles from './Label.module.css';

export type LabelProps = LabelHTMLAttributes<HTMLLabelElement> & {
  children: ReactNode;
};

export function Label({ className, children, ...rest }: LabelProps) {
  const classes = [styles.label, className].filter(Boolean).join(' ');
  return (
    <label className={classes} {...rest}>
      {children}
    </label>
  );
}
