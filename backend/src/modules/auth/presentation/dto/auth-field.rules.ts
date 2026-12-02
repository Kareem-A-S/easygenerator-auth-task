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

/**
 * Name: letters only (any alphabet — Unicode \p{L}), words separated by single spaces.
 * No digits, symbols, punctuation or control characters.
 */
export const NAME_PATTERN = /^\p{L}+(?: \p{L}+)*$/u;

/** Trims and collapses runs of whitespace so "  Jane   Doe " becomes "Jane Doe". */
export const normalizeName = ({ value }: { value: unknown }) =>
  typeof value === 'string' ? value.trim().replace(/\s+/g, ' ') : value;
