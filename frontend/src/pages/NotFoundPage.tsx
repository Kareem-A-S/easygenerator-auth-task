import { ArrowLeft } from 'lucide-react';
import { motion } from 'motion/react';
import { Link } from 'react-router-dom';
import { AuthCanvas, BrandLogo, Swoosh, ThemeToggle } from '@/shared/ui';
import styles from './NotFoundPage.module.css';

const DIGITS = ['4', '0', '4'];
const EASE = [0.22, 1, 0.36, 1] as const;

/**
 * 404 in the app's visual language: canvas burst, digits springing in, swoosh, one action.
 * "Take me back" goes to "/" — the route guards already send signed-in users to /app
 * and everyone else to /signin, so this page needs no session logic of its own.
 */
export function NotFoundPage() {
  return (
    <AuthCanvas>
      <div className={styles.page}>
        <header className={styles.header}>
          <BrandLogo to="/" />
          <ThemeToggle />
        </header>

        <main id="main" tabIndex={-1} className={styles.main}>
          <p className={styles.code} aria-hidden="true">
            <Swoosh delay={0.7}>
              {DIGITS.map((digit, i) => (
                <motion.span
                  key={i}
                  className={styles.digit}
                  initial={{ opacity: 0, y: 40, rotate: i === 1 ? -12 : 8 }}
                  animate={{ opacity: 1, y: 0, rotate: 0 }}
                  transition={{ type: 'spring', stiffness: 220, damping: 18, delay: 0.25 + i * 0.1 }}
                >
                  {digit}
                </motion.span>
              ))}
            </Swoosh>
          </p>

          <motion.div
            className={styles.copy}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.75, ease: EASE }}
          >
            <h1 className={styles.title}>Page not found</h1>
            <p className={styles.text}>The page you’re looking for doesn’t exist or has moved.</p>
            <Link to="/" className={styles.back}>
              <ArrowLeft size={18} strokeWidth={2.5} aria-hidden="true" />
              Take me back
            </Link>
          </motion.div>
        </main>
      </div>
    </AuthCanvas>
  );
}
