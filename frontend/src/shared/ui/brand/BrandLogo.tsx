import styles from './BrandLogo.module.css';
import logoSrc from './logo.png';

type BrandLogoProps = {
  href?: string;
  /** Use on dark backgrounds where the PNG’s dark “generator” disappears */
  onDark?: boolean;
  showWordmark?: boolean;
};

export function BrandLogo({
  href = '/',
  onDark = false,
  showWordmark = true,
}: BrandLogoProps) {
  const classes = [styles.brand, onDark ? styles.onDark : undefined]
    .filter(Boolean)
    .join(' ');

  const content = (
    <>
      <img className={styles.mark} src={logoSrc} alt="" />
      {showWordmark ? (
        <span className={styles.wordmark} aria-label="easygenerator">
          <span className={styles.wordmarkAccent}>easy</span>generator
        </span>
      ) : (
        <span className="visually-hidden">easygenerator</span>
      )}
    </>
  );

  if (href) {
    return (
      <a className={classes} href={href}>
        {content}
      </a>
    );
  }

  return <div className={classes}>{content}</div>;
}
