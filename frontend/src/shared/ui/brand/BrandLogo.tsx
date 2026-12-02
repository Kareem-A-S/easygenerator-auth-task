import { Link } from 'react-router-dom';
import styles from './BrandLogo.module.css';
import logoDark from './logo-dark.png';
import logoLight from './logo.png';

/**
 * easygenerator logo — brand asset of easygenerator, used for this test task only.
 * The PNG already contains the wordmark; the dark variant recolours only the
 * black "generator" text so it stays legible on dark backgrounds.
 */
export function BrandLogo({ to, height = '2rem' }: { to?: string; height?: string }) {
  const images = (
    <>
      <img className={`${styles.img} ${styles.light}`} src={logoLight} alt="easygenerator" style={{ height }} />
      <img className={`${styles.img} ${styles.dark}`} src={logoDark} alt="" aria-hidden="true" style={{ height }} />
    </>
  );

  return to ? (
    <Link to={to} className={styles.brand} aria-label="easygenerator home">
      {images}
    </Link>
  ) : (
    <span className={styles.brand}>{images}</span>
  );
}
