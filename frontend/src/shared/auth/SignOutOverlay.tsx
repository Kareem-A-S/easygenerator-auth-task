import { AnimatePresence, motion } from 'motion/react';
import { useEffect } from 'react';
import { useSessionContext, type SignOutReason } from '@/shared/auth/session-context';
import { Button } from '@/shared/ui/button/Button';
import styles from './SignOutOverlay.module.css';

const MESSAGES: Record<SignOutReason, { title: string; body: string }> = {
  user: { title: 'Signed out', body: 'See you soon 👋' },
  expired: { title: 'Your session ended', body: 'You’ve been signed out to keep your account safe.' },
  'other-tab': { title: 'Signed out', body: 'You signed out in another tab, so we did the same here.' },
};

/** How long the message stays before the veil lifts on its own. */
const DWELL_MS = 2200;

/**
 * Calm sign-out: a soft veil fades over the page (never a sudden jump or a red error),
 * a gentle message appears, then the veil lifts to reveal the sign-in page.
 * Lives in the root layout so it survives the route change happening underneath.
 */
export function SignOutOverlay() {
  const { leaving, signOutReason, clearSignOutReason } = useSessionContext();
  const visible = leaving || signOutReason !== null;
  const message = signOutReason ? MESSAGES[signOutReason] : null;

  // Lift the veil automatically once the message has been shown.
  useEffect(() => {
    if (!signOutReason) return;
    const timer = setTimeout(clearSignOutReason, DWELL_MS);
    return () => clearTimeout(timer);
  }, [signOutReason, clearSignOutReason]);

  // Escape dismisses early (keyboard users shouldn't have to wait).
  useEffect(() => {
    if (!signOutReason) return;
    const onKey = (event: KeyboardEvent) => event.key === 'Escape' && clearSignOutReason();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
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
                  key="card"
                  className={styles.card}
                  initial={{ opacity: 0, y: 12, scale: 0.98 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: -8 }}
                  transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
                >
                  <p className={styles.title}>{message.title}</p>
                  <p className={styles.body}>{message.body}</p>
                  <Button variant="ghost" onClick={clearSignOutReason} className={styles.continue}>
                    Continue
                  </Button>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
