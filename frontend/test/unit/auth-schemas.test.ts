import { describe, expect, it } from 'vitest';
import { signInSchema, signUpSchema } from '@/features/auth/domain/auth.schemas';

const valid = { email: 'jane@example.com', name: 'Jane Doe', password: 'Coffee4ever!' };

/** First error message per field — what the form shows. */
function firstErrors(schema: typeof signUpSchema | typeof signInSchema, input: object) {
  const result = schema.safeParse(input);
  if (result.success) return {};
  const out: Record<string, string> = {};
  for (const issue of result.error.issues) {
    const field = String(issue.path[0]);
    out[field] ??= issue.message;
  }
  return out;
}

describe('signUpSchema — same rules and wording as the backend DTO', () => {
  it('accepts a valid payload and normalises it', () => {
    const parsed = signUpSchema.parse({ ...valid, email: '  Jane@Example.COM ', name: '  Jane    Doe ' });
    expect(parsed).toEqual({ email: 'jane@example.com', name: 'Jane Doe', password: 'Coffee4ever!' });
  });

  describe('password', () => {
    it.each([
      ['', 'Password is required'],
      ['abc1!', 'Password must be at least 8 characters'],
      ['abcdefgh', 'Password must contain at least one number'],
      ['abcdefg1', 'Password must contain at least one special character'],
      ['12345678!', 'Password must contain at least one letter'],
      ['a1!' + 'x'.repeat(70), 'Password must be at most 72 characters'],
    ])('%j → "%s"', (password, message) => {
      expect(firstErrors(signUpSchema, { ...valid, password }).password).toBe(message);
    });
  });

  describe('name', () => {
    it.each([
      ['', 'Name is required'],
      ['Jo', 'Name must be at least 3 characters'],
      ['Jane2', 'Name can only contain letters and single spaces between words'],
      ['Jane-Doe', 'Name can only contain letters and single spaces between words'],
      ["O'Neil", 'Name can only contain letters and single spaces between words'],
    ])('%j → "%s"', (name, message) => {
      expect(firstErrors(signUpSchema, { ...valid, name }).name).toBe(message);
    });

    it.each(['José Núñez', 'كريم شعلان', 'Zoë'])('accepts %j (any alphabet)', (name) => {
      expect(firstErrors(signUpSchema, { ...valid, name })).toEqual({});
    });
  });

  describe('email', () => {
    it.each([
      ['', 'Email is required'],
      ['not-an-email', 'Email must be a valid email address'],
      [`${'a'.repeat(250)}@b.co`, 'Email must be at most 254 characters'],
    ])('%j → "%s"', (email, message) => {
      expect(firstErrors(signUpSchema, { ...valid, email }).email).toBe(message);
    });
  });
});

describe('signInSchema', () => {
  it('no complexity rules on sign-in (would leak the policy)', () => {
    expect(firstErrors(signInSchema, { email: 'a@b.co', password: 'x' })).toEqual({});
  });

  it('requires both fields', () => {
    expect(firstErrors(signInSchema, { email: '', password: '' })).toEqual({
      email: 'Email is required',
      password: 'Password is required',
    });
  });
});
