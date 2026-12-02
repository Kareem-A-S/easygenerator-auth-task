import { CircleAlert, CircleCheck, Info } from 'lucide-react';
import { motion } from 'motion/react';
import type { ReactNode } from 'react';
import { reveal } from '@/shared/motion/presets';
import styles from './Alert.module.css';

type AlertTone = 'error' | 'info' | 'success';

const ICONS = { error: CircleAlert, info: Info, success: CircleCheck } as const;

/**
 * Form-level message. Errors use role="alert" (announced immediately);
 * info/success use role="status" (announced politely). Wrap in AnimatePresence.
 */
export function Alert({ tone = 'error', children }: { tone?: AlertTone; children: ReactNode }) {
  const Icon = ICONS[tone];
  return (
    <motion.div {...reveal} className={styles.wrapper}>
      <div className={`${styles.alert} ${styles[tone]}`} role={tone === 'error' ? 'alert' : 'status'}>
        <Icon size={18} strokeWidth={2.5} aria-hidden="true" className={styles.icon} />
        <div>{children}</div>
      </div>
    </motion.div>
  );
}
