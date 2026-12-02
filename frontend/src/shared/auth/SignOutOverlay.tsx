import { AnimatePresence, motion } from 'motion/react';
import { useEffect } from 'react';
import { useSessionContext, type SignOutReason } from '@/shared/auth/session-context';
import styles from './SignOutOverlay.module.css';

const MESSAGES: Record<SignOutReason, { title: string; body: string }> = {
  user: { title: 'You’re signed out', body: 'See you next time.' },
  expired: { title: 'Your session ended', body: 'For your safety, please sign in again.' },
  'other-tab': { title: 'You’re signed out', body: 'You signed out in another tab.' },
};

/** How long the message stays before the veil lifts on its own (the bar shows it). */
const DWELL_MS = 2200;

const EASE = [0.22, 1, 0.36, 1] as const;

/**
 * Calm sign-out: a soft blurred veil, a check that draws itself, a gentle message,
 * and a thin bar that fills while it waits — then the veil lifts to the sign-in page.
 * Lives in the root layout so it survives the route change happening underneath.
 */
export function SignOutOverlay() {
  const { leaving, signOutReason, clearSignOutReason } = useSessionContext();
  const visible = leaving || signOutReason !== null;
  const message = signOutReason ? MESSAGES[signOutReason] : null;

  useEffect(() => {
    if (!signOutReason) return;
    const timer = setTimeout(clearSignOutReason, DWELL_MS);
    const onKey = (event: KeyboardEvent) => event.key === 'Escape' && clearSignOutReason();
    window.addEventListener('keydown', onKey);
    return () => {
      clearTimeout(timer);
      window.removeEventListener('keydown', onKey);
    };
  }, [signOutReason, clearSignOutReason]);

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          key="veil"
          className={styles.veil}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0, transition: { duration: 0.9, ease: [0.65, 0, 0.35, 1] } }}
          transition={{ duration: 0.7, ease: [0.65, 0, 0.35, 1] }}
        >
          <div role="status" aria-live="polite" className={styles.center}>
            <AnimatePresence>
              {message && (
                <motion.div
                  key="message"
                  className={styles.message}
                  initial="hidden"
                  animate="shown"
                  exit={{ opacity: 0, y: -8, transition: { duration: 0.3 } }}
                  variants={{ hidden: {}, shown: { transition: { staggerChildren: 0.08 } } }}
                >
                  <motion.svg
                    className={styles.mark}
                    viewBox="0 0 48 48"
                    aria-hidden="true"
                    variants={{ hidden: { scale: 0.6, opacity: 0 }, shown: { scale: 1, opacity: 1 } }}
                    transition={{ type: 'spring', stiffness: 260, damping: 20 }}
                  >
                    <circle cx="24" cy="24" r="22" className={styles.markCircle} />
                    <motion.path
                      d="M15 24.5l6.5 6.5L33.5 18"
                      className={styles.markCheck}
                      variants={{ hidden: { pathLength: 0 }, shown: { pathLength: 1 } }}
                      transition={{ duration: 0.5, delay: 0.25, ease: EASE }}
                    />
                  </motion.svg>
                  <motion.p
                    className={styles.title}
                    variants={{ hidden: { opacity: 0, y: 10 }, shown: { opacity: 1, y: 0 } }}
                    transition={{ duration: 0.5, ease: EASE }}
                  >
                    {message.title}
                  </motion.p>
                  <motion.p
                    className={styles.body}
                    variants={{ hidden: { opacity: 0, y: 10 }, shown: { opacity: 1, y: 0 } }}
                    transition={{ duration: 0.5, ease: EASE }}
                  >
                    {message.body}
                  </motion.p>
                  <motion.div
                    className={styles.progress}
                    aria-hidden="true"
                    variants={{ hidden: { opacity: 0 }, shown: { opacity: 1 } }}
                  >
                    <span className={styles.progressFill} style={{ animationDuration: `${DWELL_MS}ms` }} />
                  </motion.div>
                  <motion.button
                    type="button"
                    className={styles.skip}
                    onClick={clearSignOutReason}
                    variants={{ hidden: { opacity: 0 }, shown: { opacity: 1 } }}
                  >
                    Skip
                  </motion.button>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
