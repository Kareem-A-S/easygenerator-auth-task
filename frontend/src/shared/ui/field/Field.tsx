import type { ReactNode } from 'react';
import { Input, type InputProps } from '../input/Input';
import { Label } from '../label/Label';
import styles from './Field.module.css';

export type FieldProps = {
  id: string;
  label: string;
  error?: string;
  hint?: string;
  inputProps?: Omit<InputProps, 'id' | 'aria-invalid' | 'aria-describedby'>;
  children?: ReactNode;
};

export function Field({ id, label, error, hint, inputProps }: FieldProps) {
  const describedBy = error ? `${id}-error` : hint ? `${id}-hint` : undefined;

  return (
    <div className={styles.field}>
      <Label htmlFor={id}>{label}</Label>
      <Input
        id={id}
        aria-invalid={Boolean(error) || undefined}
        aria-describedby={describedBy}
        {...inputProps}
      />
      {error ? (
        <p id={`${id}-error`} className={styles.error} role="alert">
          {error}
        </p>
      ) : hint ? (
        <p id={`${id}-hint`} className={styles.hint}>
          {hint}
        </p>
      ) : null}
    </div>
  );
}
