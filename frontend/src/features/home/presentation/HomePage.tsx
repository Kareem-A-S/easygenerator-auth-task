import { motion } from 'motion/react';
import { useSession } from '@/shared/auth/session';
import { AuthCanvas } from '@/shared/ui';
import styles from './HomePage.module.css';
import { PlaceholderCards } from './PlaceholderCards';
import { TopBar } from './TopBar';
import { WelcomeHeadline } from './WelcomeHeadline';

/** Protected app page: the required welcome message + a light, playful workspace preview. */
export function HomePage() {
  const { user } = useSession();
  // ProtectedRoute guarantees a user; this guard only covers the frame where sign-out completes.
  if (!user) return null;

  const firstName = user.name.split(' ')[0];

  return (
    <AuthCanvas burst={false}>
      <div className={styles.shell}>
        <TopBar user={user} />
        <main id="main" tabIndex={-1} className={styles.main}>
          <section className={styles.hero}>
            <motion.p
              className={styles.eyebrow}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5 }}
            >
              Hi {firstName} 👋
            </motion.p>
            <WelcomeHeadline />
            <motion.p
              className={styles.lead}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.6, delay: 0.8 }}
            >
              Here’s your workspace. The courses below are placeholders — the coffee is real.
            </motion.p>
          </section>
          <PlaceholderCards />
        </main>
      </div>
    </AuthCanvas>
  );
}
