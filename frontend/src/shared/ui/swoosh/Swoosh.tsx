import { motion } from 'motion/react';
import type { ReactNode } from 'react';
import styles from './Swoosh.module.css';

/**
 * Hand-drawn coral underline that draws itself under a word — our own take on
 * the brand's marker-stroke accent. Purely decorative (aria-hidden).
 *
 * The "draw" is a left-to-right clip reveal, not SVG pathLength: the path is stretched
 * to the word's width with a constant stroke (non-scaling-stroke), and Chrome computes
 * pathLength dashes in a different coordinate space then — only ~1/stretch of the line showed.
 */
export function Swoosh({ children, delay = 0.35 }: { children: ReactNode; delay?: number }) {
  return (
    <span className={styles.wrap}>
      {children}
      <motion.svg
        className={styles.svg}
        viewBox="0 0 200 20"
        preserveAspectRatio="none"
        aria-hidden="true"
        initial={{ clipPath: 'inset(-50% 100% -50% 0)' }}
        animate={{ clipPath: 'inset(-50% 0% -50% 0)' }}
        transition={{ duration: 0.9, delay, ease: [0.65, 0, 0.35, 1] }}
      >
        <path d="M3 14 C 40 5, 92 3, 128 7 S 182 13, 197 6" className={styles.path} />
      </motion.svg>
    </span>
  );
}
