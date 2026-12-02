import { motion } from 'motion/react';
import { useSession } from '@/shared/auth/session';
import { AuthCanvas } from '@/shared/ui';
import styles from './HomePage.module.css';
import { AccountCard } from './AccountCard';
import { TopBar } from './TopBar';
import { WelcomeHeadline } from './WelcomeHeadline';

/** Protected app page: the required welcome message and the signed-in user's account details. */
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
              Hi {firstName}
            </motion.p>
            <WelcomeHeadline />
          </section>
          <AccountCard user={user} />
        </main>
      </div>
    </AuthCanvas>
  );
}
