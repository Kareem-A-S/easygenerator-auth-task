import styles from './Spinner.module.css';

/** Inline spinner (decorative — pair it with text or aria-busy on the parent). */
export function Spinner({ size = '1em' }: { size?: string }) {
  return <span className={styles.spinner} style={{ width: size, height: size }} aria-hidden="true" />;
}
