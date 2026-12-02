import { useGSAP } from '@gsap/react';
import gsap from 'gsap';
import { useRef } from 'react';
import { Swoosh } from '@/shared/ui';
import styles from './WelcomeHeadline.module.css';

gsap.registerPlugin(useGSAP);

const TEXT = 'Welcome to the application.';
const SWOOSH_WORD = 'application.';

/**
 * The required welcome message, revealed letter by letter (GSAP).
 * Screen readers get the sentence once, as plain text; the animated letters are aria-hidden.
 */
export function WelcomeHeadline() {
  const scope = useRef<HTMLHeadingElement>(null);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add('(prefers-reduced-motion: no-preference)', () => {
        gsap.from(`.${styles.char}`, {
          yPercent: 110,
          rotate: 8,
          opacity: 0,
          duration: 0.8,
          ease: 'power4.out',
          stagger: 0.022,
          delay: 0.15,
        });
      });
      return () => mm.revert();
    },
    { scope },
  );

  const words = TEXT.split(' ');

  return (
    <h1 ref={scope} className={styles.headline}>
      <span className="visually-hidden">{TEXT}</span>
      <span aria-hidden="true">
        {words.map((word, w) => {
          const letters = (
            <span className={styles.word}>
              {[...word].map((ch, i) => (
                <span key={i} className={styles.char}>
                  {ch}
                </span>
              ))}
            </span>
          );
          return (
            <span key={w}>
              {word === SWOOSH_WORD ? <Swoosh delay={0.9}>{letters}</Swoosh> : letters}
              {w < words.length - 1 && ' '}
            </span>
          );
        })}
      </span>
    </h1>
  );
}
