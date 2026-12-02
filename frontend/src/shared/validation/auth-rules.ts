/**
 * Field rules from the task brief.
 * MIRRORS backend/src/modules/auth/presentation/dto/auth-field.rules.ts — keep both identical.
 * Frontend validation is for UX; the API is the authority.
 */
export const PASSWORD_MIN_LENGTH = 8;
export const PASSWORD_MAX_LENGTH = 72; // bcrypt ignores bytes beyond 72
export const NAME_MIN_LENGTH = 3;
export const NAME_MAX_LENGTH = 100;
export const EMAIL_MAX_LENGTH = 254;

/** Letters only (any alphabet), single spaces between words. */
export const NAME_PATTERN = /^\p{L}+(?: \p{L}+)*$/u;

export interface PasswordRule {
  id: 'length' | 'letter' | 'number' | 'special';
  label: string;
  test: (value: string) => boolean;
}

export const PASSWORD_RULES: readonly PasswordRule[] = [
  { id: 'length', label: `At least ${PASSWORD_MIN_LENGTH} characters`, test: (v) => v.length >= PASSWORD_MIN_LENGTH },
  { id: 'letter', label: 'One letter', test: (v) => /[A-Za-z]/.test(v) },
  { id: 'number', label: 'One number', test: (v) => /\d/.test(v) },
  { id: 'special', label: 'One special character', test: (v) => /[^A-Za-z0-9]/.test(v) },
];

export type StrengthLevel = 0 | 1 | 2 | 3 | 4;

/** 0–4 = number of rules met. 4 means every requirement from the brief is satisfied. */
export function passwordStrength(value: string): StrengthLevel {
  return PASSWORD_RULES.filter((rule) => rule.test(value)).length as StrengthLevel;
}

export const STRENGTH_LABELS: Record<StrengthLevel, string> = {
  0: 'Too short',
  1: 'Weak',
  2: 'Fair',
  3: 'Almost there',
  4: 'Strong',
};
