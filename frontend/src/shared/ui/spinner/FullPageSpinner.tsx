import styles from './FullPageSpinner.module.css';

/** Accessible full-page loading state (styled properly in 2e). */
export function FullPageSpinner({ label = 'Loading' }: { label?: string }) {
  return (
    <div className={styles.wrapper} role="status" aria-live="polite">
      <span className={styles.spinner} aria-hidden="true" />
      <span className="visually-hidden">{label}</span>
    </div>
  );
}
