import { useGSAP } from '@gsap/react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useRef } from 'react';
import styles from './ScrollStatement.module.css';

gsap.registerPlugin(useGSAP, ScrollTrigger);

const LINES = [
  { before: 'Checks your details ', accent: 'as you type', after: '.' },
  { before: 'Keeps your session in a cookie ', accent: 'no script can touch', after: '.' },
  { before: 'Signs you out ', accent: 'gently', after: '.' },
];

/**
 * Pinned scroll moment: a tall section whose inner panel sticks to the viewport
 * (CSS sticky) while three short lines rise out of a blur, scrubbed to scroll.
 * The reveal is bound to the section itself, so it always completes — on any screen height.
 * Reduced motion: normal height, everything visible. Real text throughout (no aria tricks needed).
 */
export function ScrollStatement() {
  const scope = useRef<HTMLElement>(null);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add('(prefers-reduced-motion: no-preference)', () => {
        const tl = gsap.timeline({
          scrollTrigger: {
            trigger: scope.current,
            start: 'top top',
            end: 'bottom bottom',
            scrub: 0.6,
          },
        });
        tl.from(`.${styles.eyebrow}`, { opacity: 0, y: 12, duration: 0.4 });
        gsap.utils.toArray<HTMLElement>(`.${styles.line}`).forEach((line) => {
          tl.fromTo(
            line,
            { opacity: 0.1, y: 28, filter: 'blur(8px)' },
            { opacity: 1, y: 0, filter: 'blur(0px)', duration: 1, ease: 'power2.out' },
            '>-0.2',
          );
        });
        tl.to({}, { duration: 0.5 }); // short hold with everything lit before the panel releases
      });
      return () => mm.revert();
    },
    { scope },
  );

  return (
    <section ref={scope} className={styles.section} aria-labelledby="under-the-hood">
      <div className={styles.panel}>
        <p id="under-the-hood" className={styles.eyebrow}>
          Under the hood
        </p>
        <div className={styles.lines}>
          {LINES.map((line) => (
            <p key={line.accent} className={styles.line}>
              {line.before}
              <span className={styles.accent}>{line.accent}</span>
              {line.after}
            </p>
          ))}
        </div>
      </div>
    </section>
  );
}
