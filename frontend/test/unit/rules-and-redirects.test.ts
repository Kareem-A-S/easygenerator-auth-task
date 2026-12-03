import { describe, expect, it } from 'vitest';
import { safeRedirectPath } from '@/shared/lib/safe-redirect';
import { PASSWORD_RULES, passwordStrength, STRENGTH_LABELS } from '@/shared/validation/auth-rules';

describe('password rules + strength meter', () => {
  it.each([
    ['', 0, 'Too short'],
    ['abc', 1, 'Weak'],
    ['abc1', 2, 'Fair'],
    ['abcdefg1', 3, 'Almost there'],
    ['Coffee4ever!', 4, 'Strong'],
  ])('%j → level %i (%s)', (password, level, label) => {
    expect(passwordStrength(password)).toBe(level);
    expect(STRENGTH_LABELS[passwordStrength(password)]).toBe(label);
  });

  it('each checklist rule tests exactly one requirement', () => {
    const results = (pw: string) => Object.fromEntries(PASSWORD_RULES.map((r) => [r.id, r.test(pw)]));
    expect(results('abcdefgh')).toEqual({ length: true, letter: true, number: false, special: false });
    expect(results('1!')).toEqual({ length: false, letter: false, number: true, special: true });
  });
});

describe('safeRedirectPath — open-redirect guard', () => {
  it.each([
    ['/app', '/app'],
    ['/app?tab=1#x', '/app?tab=1#x'],
  ])('allows internal path %j', (input, expected) => {
    expect(safeRedirectPath(input)).toBe(expected);
  });

  it.each([
    '//evil.com',
    '/\\evil.com',
    'https://evil.com',
    'javascript:alert(1)',
    '/ /evil.com',
    '/app\n//evil',
    '/signin',
    '/signup?x=1',
    undefined,
    42,
  ])('rejects %j → /app', (input) => {
    expect(safeRedirectPath(input)).toBe('/app');
  });
});
