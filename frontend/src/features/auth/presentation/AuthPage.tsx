import { AnimatePresence, motion } from 'motion/react';
import { useState } from 'react';
import { useLocation } from 'react-router-dom';
import { AuthCanvas, BrandLogo, GlassCard, Swoosh, ThemeToggle } from '@/shared/ui';
import { AuthForm } from './AuthForm';
import { modeFromPath } from './auth-mode';
import { ModeSwitch } from './ModeSwitch';
import styles from './AuthPage.module.css';

/**
 * Sign-in / sign-up page. One persistent component for both URLs, so the canvas
 * doesn't re-burst and the card morphs instead of remounting. Mode comes from the URL.
 */
export function AuthPage() {
  const mode = modeFromPath(useLocation().pathname);
  const isSignUp = mode === 'signup';
  // First headline draws in sync with the canvas burst; later switches redraw quickly.
  // (React's "adjust state when a prop changes" pattern — no refs read during render.)
  const [previousMode, setPreviousMode] = useState(mode);
  const [hasSwitched, setHasSwitched] = useState(false);
  if (mode !== previousMode) {
    setPreviousMode(mode);
    setHasSwitched(true);
  }
  const swooshDelay = hasSwitched ? 0.15 : 0.35;

  return (
    <AuthCanvas>
      <main id="main" tabIndex={-1} className={styles.page}>
        <header className={styles.header}>
          <BrandLogo to="/signin" />
          <ThemeToggle />
        </header>

        <AnimatePresence mode="wait" initial={false}>
          <motion.h1
            key={mode}
            className={styles.title}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.2 }}
          >
            {isSignUp ? (
              <>
                Create your <Swoosh delay={swooshDelay}>account</Swoosh>
              </>
            ) : (
              <>
                Welcome <Swoosh delay={swooshDelay}>back</Swoosh>
              </>
            )}
          </motion.h1>
        </AnimatePresence>

        <GlassCard className={styles.card}>
          <ModeSwitch mode={mode} />
          <AuthForm mode={mode} />
        </GlassCard>
      </main>
    </AuthCanvas>
  );
}
