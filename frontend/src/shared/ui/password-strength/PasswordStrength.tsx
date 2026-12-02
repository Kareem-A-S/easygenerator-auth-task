import { useGSAP } from '@gsap/react';
import gsap from 'gsap';
import { AnimatePresence, motion } from 'motion/react';
import { useRef } from 'react';
import { spring } from '@/shared/motion/presets';
import {
  PASSWORD_RULES,
  passwordStrength,
  STRENGTH_LABELS,
} from '@/shared/validation/auth-rules';
import styles from './PasswordStrength.module.css';

gsap.registerPlugin(useGSAP);

interface PasswordStrengthProps {
  password: string;
  /** id for aria-describedby on the password input */
  id?: string;
}

/**
 * Live password feedback: a meter that fills and warms up as rules are met
 * (GSAP), a checklist whose ticks draw themselves (Motion), and a light sweep
 * once every requirement passes. Screen readers hear the level change politely.
 */
export function PasswordStrength({ password, id }: PasswordStrengthProps) {
  const level = passwordStrength(password);
  const scope = useRef<HTMLDivElement>(null);
  const fillRef = useRef<HTMLSpanElement>(null);
  const sheenRef = useRef<HTMLSpanElement>(null);
  const previous = useRef(level);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add(
        {
          motion: '(prefers-reduced-motion: no-preference)',
          reduce: '(prefers-reduced-motion: reduce)',
        },
        (ctx) => {
          const { reduce } = ctx.conditions as { reduce: boolean };
          gsap.to(fillRef.current, {
            scaleX: Math.max(level, 0.08) / 4,
            duration: reduce ? 0 : 0.7,
            ease: 'elastic.out(1, 0.75)',
            overwrite: 'auto',
          });
          // Celebrate reaching "Strong" once — a soft sheen, nothing flashy.
          if (!reduce && level === 4 && previous.current < 4) {
            gsap.fromTo(
              sheenRef.current,
              { xPercent: -120, opacity: 1 },
              { xPercent: 120, opacity: 0, duration: 1.1, ease: 'power2.inOut', delay: 0.15 },
            );
          }
          previous.current = level;
        },
      );
      return () => mm.revert();
    },
    { dependencies: [level], scope },
  );

  return (
    <div ref={scope} id={id} className={styles.root} data-level={level}>
      <div className={styles.header}>
        <span className={styles.caption}>Password strength</span>
        <span className={styles.level} aria-live="polite" aria-atomic="true">
          <span className="visually-hidden">Password strength: </span>
          <AnimatePresence mode="wait" initial={false}>
            <motion.span
              key={level}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.18 }}
            >
              {password ? STRENGTH_LABELS[level] : '—'}
            </motion.span>
          </AnimatePresence>
        </span>
      </div>

      <div className={styles.track} aria-hidden="true">
        <span ref={fillRef} className={styles.fill}>
          <span ref={sheenRef} className={styles.sheen} />
        </span>
      </div>

      <ul className={styles.rules} aria-label="Password requirements">
        {PASSWORD_RULES.map((rule) => {
          const met = rule.test(password);
          return (
            <li key={rule.id} className={styles.rule} data-met={met || undefined}>
              <svg className={styles.icon} viewBox="0 0 20 20" aria-hidden="true">
                <motion.circle
                  cx="10"
                  cy="10"
                  r="9"
                  className={styles.iconRing}
                  animate={{ scale: met ? [1, 1.18, 1] : 1 }}
                  transition={{ duration: 0.35 }}
                />
                <motion.path
                  d="M6 10.4l2.6 2.6L14 7.6"
                  className={styles.iconCheck}
                  initial={false}
                  animate={{ pathLength: met ? 1 : 0, opacity: met ? 1 : 0 }}
                  transition={spring.snappy}
                />
              </svg>
              <span>{rule.label}</span>
              <span className="visually-hidden">{met ? ' — met' : ' — not met yet'}</span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
