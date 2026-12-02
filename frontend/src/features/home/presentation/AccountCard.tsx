import { motion } from 'motion/react';
import type { User } from '@/shared/auth/types';
import { GlassCard } from '@/shared/ui';
import styles from './AccountCard.module.css';

const memberSince = (iso: string) =>
  new Intl.DateTimeFormat(undefined, { year: 'numeric', month: 'long', day: 'numeric' }).format(
    new Date(iso),
  );

/** The signed-in user's details, as returned by the protected GET /api/users/me. */
export function AccountCard({ user }: { user: User }) {
  return (
    <motion.section
      aria-labelledby="account-heading"
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.6, delay: 0.9, ease: [0.22, 1, 0.36, 1] }}
    >
      <GlassCard className={styles.card}>
        <h2 id="account-heading" className={styles.heading}>
          Your account
        </h2>
        <dl className={styles.list}>
          <div>
            <dt>Name</dt>
            <dd>{user.name}</dd>
          </div>
          <div>
            <dt>Email</dt>
            <dd>{user.email}</dd>
          </div>
          <div>
            <dt>Member since</dt>
            <dd>
              <time dateTime={user.createdAt}>{memberSince(user.createdAt)}</time>
            </dd>
          </div>
        </dl>
      </GlassCard>
    </motion.section>
  );
}
