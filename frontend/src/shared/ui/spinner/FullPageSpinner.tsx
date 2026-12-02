import { Spinner } from './Spinner';
import styles from './FullPageSpinner.module.css';

/** Accessible full-page loading state. */
export function FullPageSpinner({ label = 'Loading' }: { label?: string }) {
  return (
    <div className={styles.wrapper} role="status" aria-live="polite">
      <Spinner size="2rem" />
      <span className="visually-hidden">{label}</span>
    </div>
  );
}
