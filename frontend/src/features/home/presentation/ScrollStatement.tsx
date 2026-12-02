import { useGSAP } from '@gsap/react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useRef } from 'react';
import styles from './ScrollStatement.module.css';

gsap.registerPlugin(useGSAP, ScrollTrigger);

const STATEMENT =
  'Signing up shouldn’t feel like paperwork. So this one checks your details as you type, keeps your session in a cookie no script can touch, slows down anyone guessing passwords, and signs you out like a friend holding the door.';

/** Words that get the brand accent once lit. */
const ACCENT = new Set(['paperwork.', 'cookie', 'door.']);

/**
 * A statement that lights up word by word as it scrolls through the viewport
 * (GSAP ScrollTrigger, scrubbed to scroll position). Reduced motion: shown fully lit.
 * Screen readers get the sentence once; the per-word spans are aria-hidden.
 */
export function ScrollStatement() {
  const scope = useRef<HTMLElement>(null);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add('(prefers-reduced-motion: no-preference)', () => {
        gsap.fromTo(
          `.${styles.word}`,
          { opacity: 0.14 },
          {
            opacity: 1,
            ease: 'none',
            stagger: 0.1,
            scrollTrigger: {
              trigger: scope.current,
              start: 'top 80%',
              // Finish when the statement is centred: a point the page can always scroll to,
              // even though the statement sits near the end of the page.
              end: 'center 55%',
              scrub: 0.6,
            },
          },
        );
      });
      return () => mm.revert();
    },
    { scope },
  );

  return (
    <section ref={scope} className={styles.section} aria-label="About this app">
      <p className={styles.statement}>
        <span className="visually-hidden">{STATEMENT}</span>
        <span aria-hidden="true">
          {STATEMENT.split(' ').map((word, i) => (
            <span key={i} className={`${styles.word} ${ACCENT.has(word) ? styles.accent : ''}`}>
              {word}{' '}
            </span>
          ))}
        </span>
      </p>
    </section>
  );
}
