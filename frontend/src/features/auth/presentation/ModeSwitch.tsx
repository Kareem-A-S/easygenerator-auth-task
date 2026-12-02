import { motion } from 'motion/react';
import { Link, useLocation } from 'react-router-dom';
import { spring } from '@/shared/motion/presets';
import type { AuthMode } from './auth-mode';
import styles from './ModeSwitch.module.css';

const MODES: { mode: AuthMode; to: string; label: string }[] = [
  { mode: 'signin', to: '/signin', label: 'Sign in' },
  { mode: 'signup', to: '/signup', label: 'Create account' },
];

/**
 * Segmented "Sign in | Create account" switch. These are real links (each mode has
 * its own URL); the active one is marked aria-current and the pill slides between them.
 */
export function ModeSwitch({ mode }: { mode: AuthMode }) {
  const location = useLocation();

  return (
    <nav aria-label="Account" className={styles.switch}>
      {MODES.map((item) => {
        const active = item.mode === mode;
        return (
          <Link
            key={item.mode}
            to={item.to}
            replace
            // Keep "where the user was heading" across mode switches.
            state={location.state}
            className={styles.option}
            aria-current={active ? 'page' : undefined}
          >
            {active && <motion.span layoutId="auth-mode-pill" className={styles.pill} transition={spring.snappy} />}
            <span className={styles.label}>{item.label}</span>
          </Link>
        );
      })}
    </nav>
  );
}
