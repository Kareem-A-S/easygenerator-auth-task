import { SignInDto } from '@modules/auth/presentation/dto/sign-in.dto';
import { SignUpDto } from '@modules/auth/presentation/dto/sign-up.dto';
import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';

/** Runs the same transform + validation the global ValidationPipe runs. */
async function errorsFor<T extends object>(cls: new () => T, body: Record<string, unknown>) {
  const instance = plainToInstance(cls, body);
  const errors = await validate(instance, { whitelist: true, forbidNonWhitelisted: true });
  return { instance, messages: errors.flatMap((e) => Object.values(e.constraints ?? {})) };
}

const valid = { email: 'jane@example.com', name: 'Jane Doe', password: 'Coffee4ever!' };

describe('SignUpDto — the field rules from the task brief', () => {
  it('accepts a valid payload', async () => {
    expect((await errorsFor(SignUpDto, valid)).messages).toEqual([]);
  });

  describe('password: ≥8 chars, ≥1 letter, ≥1 number, ≥1 special (≤72 for bcrypt)', () => {
    it.each([
      ['abc1!', 'Password must be at least 8 characters'],
      ['abcdefgh', 'Password must contain at least one number'],
      ['abcdefg1', 'Password must contain at least one special character'],
      ['12345678!', 'Password must contain at least one letter'],
      ['a1!' + 'x'.repeat(70), 'Password must be at most 72 characters'],
    ])('%j → "%s"', async (password, message) => {
      expect((await errorsFor(SignUpDto, { ...valid, password })).messages).toContain(message);
    });

    it.each(['abcdef1!', 'Coffee4ever!', 'P@ssw0rd', 'a1 aaaaa' /* space counts as special */])(
      'accepts %j',
      async (password) => {
        expect((await errorsFor(SignUpDto, { ...valid, password })).messages).toEqual([]);
      },
    );
  });

  describe('name: letters only (any alphabet), ≥3 chars, single spaces', () => {
    it.each(['Jo', 'Jane2', 'Jane!', 'Jane-Doe', "O'Neil", '<b>Jane</b>', 'J'.repeat(101)])(
      'rejects %j',
      async (name) => {
        expect((await errorsFor(SignUpDto, { ...valid, name })).messages.length).toBeGreaterThan(0);
      },
    );

    it.each(['Jane', 'José Núñez', 'كريم شعلان', 'Zoë'])('accepts %j', async (name) => {
      expect((await errorsFor(SignUpDto, { ...valid, name })).messages).toEqual([]);
    });

    it('collapses extra whitespace: "  Jane    Doe  " → "Jane Doe"', async () => {
      const { instance, messages } = await errorsFor(SignUpDto, { ...valid, name: '  Jane    Doe  ' });
      expect(messages).toEqual([]);
      expect(instance.name).toBe('Jane Doe');
    });
  });

  describe('email', () => {
    it.each(['not-an-email', 'a@', '@b.co', `${'a'.repeat(250)}@b.co`])('rejects %j', async (email) => {
      expect((await errorsFor(SignUpDto, { ...valid, email })).messages.length).toBeGreaterThan(0);
    });

    it('trims and lowercases', async () => {
      const { instance, messages } = await errorsFor(SignUpDto, { ...valid, email: '  Jane@Example.COM ' });
      expect(messages).toEqual([]);
      expect(instance.email).toBe('jane@example.com');
    });
  });

  describe('NoSQL injection / mass assignment', () => {
    it.each([
      ['email', { $ne: null }],
      ['email', { $gt: '' }],
      ['password', { $ne: null }],
      ['name', { $where: 'sleep(1000)' }],
    ])('operator object in %s is rejected', async (field, value) => {
      expect((await errorsFor(SignUpDto, { ...valid, [field]: value })).messages.length).toBeGreaterThan(0);
    });

    it('unknown property (e.g. role: "admin") is rejected', async () => {
      expect((await errorsFor(SignUpDto, { ...valid, role: 'admin' })).messages).toContain(
        'property role should not exist',
      );
    });
  });
});

describe('SignInDto', () => {
  it('accepts any non-empty password (no complexity rules on sign-in)', async () => {
    expect((await errorsFor(SignInDto, { email: 'a@b.co', password: 'x' })).messages).toEqual([]);
  });

  it.each([
    [{ email: 'a@b.co', password: '' }, 'Password is required'],
    [{ email: 'bad', password: 'x' }, 'Email must be a valid email address'],
    [{ email: 'a@b.co', password: 'x'.repeat(73) }, 'Password must be at most 72 characters'],
  ])('%j → "%s"', async (body, message) => {
    expect((await errorsFor(SignInDto, body)).messages).toContain(message);
  });

  it('rejects operator objects', async () => {
    expect(
      (await errorsFor(SignInDto, { email: { $ne: null }, password: 'x' })).messages.length,
    ).toBeGreaterThan(0);
  });
});
