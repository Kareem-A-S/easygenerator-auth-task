/** Single source for the field rules from the task brief (kept identical to the frontend). */
export const PASSWORD_MIN_LENGTH = 8;
export const PASSWORD_MAX_LENGTH = 72;

export const PASSWORD_RULES = {
  letter: /[A-Za-z]/,
  number: /\d/,
  special: /[^A-Za-z0-9]/,
} as const;

/** Only normalise real strings: anything else (e.g. `{ "$ne": null }`) must reach the validators untouched and fail. */
export const normalizeEmail = ({ value }: { value: unknown }) =>
  typeof value === 'string' ? value.trim().toLowerCase() : value;

export const trimString = ({ value }: { value: unknown }) =>
  typeof value === 'string' ? value.trim() : value;
