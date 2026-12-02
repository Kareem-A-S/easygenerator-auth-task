import { BookOpen, Coffee, Lightbulb, RefreshCw, Users } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useState } from 'react';
import { GlassCard } from '@/shared/ui';
import styles from './PlaceholderCards.module.css';

const PROGRESS = 0.73;

const TIPS = [
  'Keep modules under 10 minutes — attention spans are short, coffee breaks are shorter.',
  'A quick quiz after each module beats one 40-question final boss.',
  'Write like you talk. Your learners aren’t lawyers (unless they are).',
  'One idea per slide. Two if it’s Friday.',
  'Real examples stick. “Imagine a widget” does not.',
];

const appear = (i: number) => ({
  initial: { opacity: 0, y: 16 },
  animate: { opacity: 1, y: 0 },
  transition: { duration: 0.6, delay: 0.9 + i * 0.12, ease: [0.22, 1, 0.36, 1] as const },
});

/** Playful-but-professional placeholder content for the app page (no backend behind it). */
export function PlaceholderCards() {
  const [tip, setTip] = useState(0);

  return (
    <section className={styles.grid} aria-label="Your workspace (preview)">
      <motion.div {...appear(0)} className={styles.span2}>
        <GlassCard className={styles.card}>
          <div className={styles.cardHead}>
            <span className={styles.badge}>
              <BookOpen size={14} aria-hidden="true" /> Draft course
            </span>
            <span className={styles.muted}>Edited just now</span>
          </div>
          <div className={styles.course}>
            <div>
              <h2 className={styles.courseTitle}>Advanced Coffee Diplomacy: Negotiating the Last Cup</h2>
              <p className={styles.muted}>3 modules · 12 min · 1 very tense quiz</p>
            </div>
            <ProgressRing value={PROGRESS} />
          </div>
        </GlassCard>
      </motion.div>

      <motion.div {...appear(1)}>
        <GlassCard className={styles.card}>
          <div className={styles.cardHead}>
            <span className={styles.badge}>
              <Lightbulb size={14} aria-hidden="true" /> Tip of the day
            </span>
            <button
              type="button"
              className={styles.iconButton}
              onClick={() => setTip((t) => (t + 1) % TIPS.length)}
              aria-label="Show another tip"
              title="Show another tip"
            >
              <RefreshCw size={16} aria-hidden="true" />
            </button>
          </div>
          <div aria-live="polite" className={styles.tipBox}>
            <AnimatePresence mode="wait" initial={false}>
              <motion.p
                key={tip}
                className={styles.tip}
                initial={{ opacity: 0, x: 12 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -12 }}
                transition={{ duration: 0.25 }}
              >
                {TIPS[tip]}
              </motion.p>
            </AnimatePresence>
          </div>
        </GlassCard>
      </motion.div>

      <motion.div {...appear(2)}>
        <GlassCard className={styles.card}>
          <span className={styles.badge}>At a glance</span>
          <dl className={styles.stats}>
            <div>
              <dt><BookOpen size={16} aria-hidden="true" /> Courses</dt>
              <dd>1</dd>
            </div>
            <div>
              <dt><Users size={16} aria-hidden="true" /> Learners</dt>
              <dd>0 <span className={styles.muted}>(yet)</span></dd>
            </div>
            <div>
              <dt><Coffee size={16} aria-hidden="true" /> Coffees</dt>
              <dd>∞</dd>
            </div>
          </dl>
        </GlassCard>
      </motion.div>
    </section>
  );
}

function ProgressRing({ value }: { value: number }) {
  const percent = Math.round(value * 100);
  return (
    <div className={styles.ring} role="img" aria-label={`Course ${percent}% complete`}>
      <svg viewBox="0 0 64 64" aria-hidden="true">
        <circle cx="32" cy="32" r="27" className={styles.ringTrack} />
        <motion.circle
          cx="32"
          cy="32"
          r="27"
          className={styles.ringValue}
          initial={{ pathLength: 0 }}
          animate={{ pathLength: value }}
          transition={{ duration: 1.4, delay: 1.1, ease: [0.22, 1, 0.36, 1] }}
        />
      </svg>
      <span className={styles.ringLabel} aria-hidden="true">
        {percent}%
      </span>
    </div>
  );
}
