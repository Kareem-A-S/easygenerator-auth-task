import { ApiError } from '@/shared/api/api-error';
import type { AuthFormValues } from '@/features/auth/domain/auth.schemas';

export type FormAlert = { tone: 'error' | 'info'; message: string };

export interface MappedAuthError {
  /** Errors that belong under a specific field. */
  fieldErrors: Partial<Record<keyof AuthFormValues, { type: 'server' | 'taken'; message: string }>>;
  /** Message for the whole form, if any. */
  alert?: FormAlert;
}

const FORM_FIELDS: (keyof AuthFormValues)[] = ['email', 'name', 'password'];

/**
 * Turns any API failure into "where should the user see it".
 * Pure function → trivially unit-testable.
 */
export function mapAuthError(error: unknown): MappedAuthError {
  if (!(error instanceof ApiError)) {
    return { fieldErrors: {}, alert: { tone: 'error', message: 'Something went wrong. Please try again.' } };
  }

  switch (error.code) {
    case 'EMAIL_TAKEN':
      return { fieldErrors: { email: { type: 'taken', message: error.message } } };

    case 'INVALID_CREDENTIALS':
      // Same message for unknown email and wrong password (no account enumeration).
      return { fieldErrors: {}, alert: { tone: 'error', message: 'Invalid email or password.' } };

    case 'TOO_MANY_REQUESTS':
      // Calm, not alarming: it's a pause, not a failure.
      return {
        fieldErrors: {},
        alert: { tone: 'info', message: 'Too many attempts. Please wait a minute and try again.' },
      };

    case 'VALIDATION_ERROR': {
      const fieldErrors: MappedAuthError['fieldErrors'] = {};
      const leftovers: string[] = [];
      for (const [field, message] of Object.entries(error.fieldErrors)) {
        if (FORM_FIELDS.includes(field as keyof AuthFormValues)) {
          fieldErrors[field as keyof AuthFormValues] = { type: 'server', message };
        } else {
          leftovers.push(message);
        }
      }
      return {
        fieldErrors,
        alert: leftovers.length ? { tone: 'error', message: leftovers.join(' ') } : undefined,
      };
    }

    default:
      if (error.kind === 'network' || error.kind === 'timeout') {
        return { fieldErrors: {}, alert: { tone: 'error', message: error.message } };
      }
      return { fieldErrors: {}, alert: { tone: 'error', message: 'Something went wrong. Please try again.' } };
  }
}
