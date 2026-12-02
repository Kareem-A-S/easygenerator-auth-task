import { motion } from 'motion/react';
import type { ReactNode } from 'react';
import styles from './Swoosh.module.css';

/**
 * Hand-drawn coral underline that draws itself under a word — our own take on
 * the brand's marker-stroke accent. Purely decorative (aria-hidden).
 */
export function Swoosh({ children, delay = 0.35 }: { children: ReactNode; delay?: number }) {
  return (
    <span className={styles.wrap}>
      {children}
      <svg className={styles.svg} viewBox="0 0 200 20" preserveAspectRatio="none" aria-hidden="true">
        <motion.path
          d="M3 14 C 40 5, 92 3, 128 7 S 182 13, 197 6"
          className={styles.path}
          initial={{ pathLength: 0, opacity: 0 }}
          animate={{ pathLength: 1, opacity: 1 }}
          transition={{ duration: 0.9, delay, ease: [0.65, 0, 0.35, 1] }}
        />
      </svg>
    </span>
  );
}
