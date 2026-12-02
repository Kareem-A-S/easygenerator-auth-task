import { useGSAP } from '@gsap/react';
import gsap from 'gsap';
import { useRef, type ReactNode } from 'react';
import styles from './AuthCanvas.module.css';

gsap.registerPlugin(useGSAP);

const BLOBS = ['b1', 'b2', 'b3', 'b4'] as const;

/**
 * "Living canvas": brand-colour shapes drifting slowly behind the content, plus
 * fine grain. Calm by design (12–22s cycles). Static under reduced motion;
 * GSAP's ticker runs on requestAnimationFrame, so it pauses in background tabs.
 */
export function AuthCanvas({ children }: { children: ReactNode }) {
  const scope = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add('(prefers-reduced-motion: no-preference)', () => {
        gsap.utils.toArray<HTMLElement>(`.${styles.blob}`).forEach((blob, i) => {
          gsap.to(blob, {
            x: () => gsap.utils.random(-14, 14) + 'vw',
            y: () => gsap.utils.random(-12, 12) + 'vh',
            scale: () => gsap.utils.random(0.85, 1.2),
            rotation: () => gsap.utils.random(-25, 25),
            duration: () => gsap.utils.random(12, 22),
            ease: 'sine.inOut',
            repeat: -1,
            yoyo: true,
            repeatRefresh: true, // new random target every cycle → never loops visibly
            delay: i * -3,
          });
        });
      });
      return () => mm.revert();
    },
    { scope },
  );

  return (
    <div ref={scope} className={styles.canvas}>
      <div className={styles.layer} aria-hidden="true">
        {BLOBS.map((b) => (
          <span key={b} className={`${styles.blob} ${styles[b]}`} />
        ))}
        <span className={styles.dots} />
        <span className={styles.grain} />
      </div>
      <div className={styles.content}>{children}</div>
    </div>
  );
}
