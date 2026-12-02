import { useGSAP } from '@gsap/react';
import gsap from 'gsap';
import { useRef, type ReactNode } from 'react';
import styles from './AuthCanvas.module.css';

gsap.registerPlugin(useGSAP);

const BLOBS = ['b1', 'b2', 'b3', 'b4'] as const;

/** Matches Swoosh's default delay so the burst and the underline start together. */
const BURST_DELAY_S = 0.35;

/**
 * "Living canvas": brand-colour shapes behind the content, plus dots and grain.
 * On mount they burst out from behind the card (the screen centre) to their
 * places — in sync with the headline swoosh — then drift slowly (12–22s cycles).
 * Static under reduced motion; GSAP runs on requestAnimationFrame, so it pauses in background tabs.
 */
export function AuthCanvas({ children, burst = true }: { children: ReactNode; burst?: boolean }) {
  const scope = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      // Two layers per shape: the slot bursts in (position/scale/fade), the blob drifts.
      // Separate elements → the two animations never fight over the same properties.
      const slots = gsap.utils.toArray<HTMLElement>(`.${styles.slot}`);
      const blobs = gsap.utils.toArray<HTMLElement>(`.${styles.blob}`);
      const mm = gsap.matchMedia();

      mm.add('(prefers-reduced-motion: no-preference)', () => {
        const drift = () =>
          blobs.forEach((blob, i) => {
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
              delay: i * 0.4,
            });
          });

        if (!burst) {
          drift();
          return;
        }

        // Offset of each blob's centre from the screen centre → start there, fly home.
        const cx = window.innerWidth / 2;
        const cy = window.innerHeight / 2;
        const tl = gsap.timeline({ delay: BURST_DELAY_S, onComplete: drift });
        slots.forEach((slot, i) => {
          const r = slot.getBoundingClientRect();
          tl.fromTo(
            slot,
            {
              x: cx - (r.left + r.width / 2),
              y: cy - (r.top + r.height / 2),
              scale: 0.15,
              rotation: gsap.utils.random(-60, 60),
              opacity: 0,
            },
            { x: 0, y: 0, scale: 1, rotation: 0, opacity: 1, duration: 1.6, ease: 'expo.out' },
            i * 0.07,
          );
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
          <span key={b} className={`${styles.slot} ${styles[b]}`}>
            <span className={styles.blob} />
          </span>
        ))}
        <span className={styles.dots} />
        <span className={styles.grain} />
      </div>
      <div className={styles.content}>{children}</div>
    </div>
  );
}
