import { Eye, EyeOff } from 'lucide-react';
import { useState } from 'react';
import { Input, type InputProps } from '../input/Input';
import styles from './PasswordInput.module.css';

export type PasswordInputProps = Omit<InputProps, 'type'>;

/**
 * Password input with a show/hide toggle. No autocorrect/capitalisation/spellcheck,
 * but `autoComplete` is passed through so password managers keep working.
 */
export function PasswordInput({ id, ...rest }: PasswordInputProps) {
  const [visible, setVisible] = useState(false);
  const label = visible ? 'Hide password' : 'Show password';

  return (
    <div className={styles.wrapper}>
      <Input
        id={id}
        type={visible ? 'text' : 'password'}
        autoCapitalize="none"
        autoCorrect="off"
        spellCheck={false}
        className={styles.input}
        {...rest}
      />
      <button
        type="button"
        className={styles.toggle}
        onClick={() => setVisible((v) => !v)}
        aria-label={label}
        aria-pressed={visible}
        aria-controls={id}
        title={label}
      >
        {visible ? <EyeOff size={18} aria-hidden="true" /> : <Eye size={18} aria-hidden="true" />}
      </button>
    </div>
  );
}
