import type { Transition } from 'motion/react';

/** Shared motion language: calm, soft springs — nothing bouncy or abrupt. */
export const spring = {
  soft: { type: 'spring', stiffness: 260, damping: 30, mass: 0.9 } satisfies Transition,
  snappy: { type: 'spring', stiffness: 420, damping: 32 } satisfies Transition,
  gentle: { type: 'spring', stiffness: 140, damping: 24 } satisfies Transition,
};

export const ease = {
  out: [0.22, 1, 0.36, 1] as const,
  inOut: [0.65, 0, 0.35, 1] as const,
};

/** Height-aware reveal for messages that push content (errors, alerts). */
export const reveal = {
  initial: { opacity: 0, height: 0, y: -4 },
  animate: { opacity: 1, height: 'auto', y: 0 },
  exit: { opacity: 0, height: 0, y: -4 },
  transition: { duration: 0.24, ease: ease.out },
};
