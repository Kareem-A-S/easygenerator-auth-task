import { CircleAlert } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import type { ReactNode } from 'react';
import { reveal } from '@/shared/motion/presets';
import { Input, type InputProps } from '../input/Input';
import { Label } from '../label/Label';
import styles from './Field.module.css';

/** Accessibility wiring a field hands to its control. */
export interface FieldControlProps {
  id: string;
  'aria-invalid'?: true;
  'aria-describedby'?: string;
}

export type FieldProps = {
  id: string;
  label: string;
  /** Message (string) or rich content, e.g. a message with a link. */
  error?: ReactNode;
  hint?: ReactNode;
  /** Plain input props, or… */
  inputProps?: Omit<InputProps, 'id' | 'aria-invalid' | 'aria-describedby'>;
  /** …a custom control (e.g. PasswordInput) that receives the a11y wiring. */
  children?: (control: FieldControlProps) => ReactNode;
};

/**
 * Label + control + hint + error. Errors are shown with colour, icon, text and
 * the field's border/label (never colour alone) and are linked via aria-describedby.
 */
export function Field({ id, label, error, hint, inputProps, children }: FieldProps) {
  const errorId = `${id}-error`;
  const hintId = `${id}-hint`;
  const describedBy = [error && errorId, hint && hintId].filter(Boolean).join(' ') || undefined;
  const control: FieldControlProps = {
    id,
    'aria-invalid': error ? true : undefined,
    'aria-describedby': describedBy,
  };

  return (
    <div className={styles.field} data-invalid={error ? '' : undefined}>
      <Label htmlFor={id} className={styles.label}>
        {label}
      </Label>
      {children ? children(control) : <Input {...inputProps} {...control} />}
      {hint && (
        <div id={hintId} className={styles.hint}>
          {hint}
        </div>
      )}
      {/* Live region stays mounted so screen readers announce errors as they appear. */}
      <div aria-live="polite">
        <AnimatePresence initial={false}>
          {error && (
            <motion.p key="error" id={errorId} className={styles.error} {...reveal}>
              <CircleAlert size={16} strokeWidth={2.5} aria-hidden="true" className={styles.errorIcon} />
              <span>{error}</span>
            </motion.p>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
