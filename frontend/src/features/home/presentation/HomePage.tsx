import { motion } from 'motion/react';
import { useSession } from '@/shared/auth/session';
import { AuthCanvas } from '@/shared/ui';
import styles from './HomePage.module.css';
import { ScrollStatement } from './ScrollStatement';
import { TopBar } from './TopBar';
import { WelcomeHeadline } from './WelcomeHeadline';

/** Protected app page: the required welcome message, a small scroll moment, and a sign-off. */
export function HomePage() {
  const { user } = useSession();
  // ProtectedRoute guarantees a user; this guard only covers the frame where sign-out completes.
  if (!user) return null;

  const firstName = user.name.split(' ')[0];

  return (
    <AuthCanvas burst={false}>
      <div className={styles.shell}>
        <TopBar user={user} />
        <main id="main" tabIndex={-1}>
          <section className={styles.hero}>
            <div className={styles.heroText}>
              <motion.p
                className={styles.eyebrow}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5 }}
              >
                Hi {firstName}
              </motion.p>
              <WelcomeHeadline />
              <motion.p
                className={styles.lead}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ duration: 0.6, delay: 1.1 }}
              >
                Here’s a little something while you’re here.
              </motion.p>
            </div>
            <motion.div
              className={styles.scrollCue}
              aria-hidden="true"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.6, delay: 1.6 }}
            >
              <span>Scroll</span>
              <span className={styles.cueLine} />
            </motion.div>
          </section>

          <ScrollStatement />
        </main>

        <footer className={styles.footer}>
          <span className={styles.dot} aria-hidden="true" />
          Designed &amp; built by Kareem Shalan · 2026
        </footer>
      </div>
    </AuthCanvas>
  );
}
