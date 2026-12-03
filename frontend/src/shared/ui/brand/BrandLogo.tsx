import { Link } from 'react-router-dom';
import styles from './BrandLogo.module.css';
import logoDark from './logo-dark.png';
import logoLight from './logo.png';

/** Intrinsic size of logo.png: lets the browser reserve the box before the image loads (no layout shift). */
const LOGO_WIDTH = 249;
const LOGO_HEIGHT = 88;

/**
 * easygenerator logo — brand asset of easygenerator, used for this test task only.
 * The PNG already contains the wordmark; the dark variant recolours only the
 * black "generator" text so it stays legible on dark backgrounds.
 */
export function BrandLogo({ to, height = '2rem' }: { to?: string; height?: string }) {
  const size = { width: LOGO_WIDTH, height: LOGO_HEIGHT, style: { height } };
  const images = (
    <>
      <img className={`${styles.img} ${styles.light}`} src={logoLight} alt="easygenerator" {...size} />
      <img className={`${styles.img} ${styles.dark}`} src={logoDark} alt="" aria-hidden="true" {...size} />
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
