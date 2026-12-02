import type { HTMLAttributes, ReactNode } from 'react';
import styles from './GlassCard.module.css';

/** Frosted surface used for the auth card and app content. */
export function GlassCard({
  children,
  className,
  ...rest
}: HTMLAttributes<HTMLDivElement> & { children: ReactNode }) {
  return (
    <div className={[styles.card, className].filter(Boolean).join(' ')} {...rest}>
      {children}
    </div>
  );
}
