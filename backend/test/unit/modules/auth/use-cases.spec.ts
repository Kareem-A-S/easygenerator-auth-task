import { SignInUseCase } from '@modules/auth/application/use-cases/sign-in.use-case';
import { SignUpUseCase } from '@modules/auth/application/use-cases/sign-up.use-case';
import type { PasswordHasher } from '@modules/auth/application/ports/password-hasher.port';
import { User } from '@modules/users/domain/entities/user.entity';
import type { UserRepository } from '@modules/users/domain/repositories/user.repository';
import type { TokenPayload, TokenService } from '@shared/auth/token-service.port';
import {
  EmailAlreadyExistsException,
  InvalidCredentialsException,
} from '@shared/domain/exceptions/domain.exception';

const existingUser = User.create({
  id: 'u1',
  email: 'jane@example.com',
  name: 'Jane Doe',
  passwordHash: 'stored-hash',
  createdAt: new Date('2026-01-01T00:00:00Z'),
});

function fakes() {
  const users: jest.Mocked<UserRepository> = {
    findByEmail: jest.fn(),
    findById: jest.fn(),
    create: jest.fn(),
  };
  const hasher: jest.Mocked<PasswordHasher> = {
    hash: jest.fn(async (plain: string) => `hashed(${plain})`),
    compare: jest.fn(),
  };
  const tokens: jest.Mocked<TokenService> = {
    sign: jest.fn(async (_payload: TokenPayload) => 'signed.jwt.token'),
    verify: jest.fn(),
  };
  return { users, hasher, tokens };
}

describe('SignUpUseCase', () => {
  it('hashes the password, stores the user and returns a token + public user', async () => {
    const { users, hasher, tokens } = fakes();
    users.findByEmail.mockResolvedValue(null);
    users.create.mockImplementation(async (input) =>
      User.create({ id: 'new', ...input, createdAt: new Date() }),
    );

    const result = await new SignUpUseCase(users, hasher, tokens).execute({
      email: 'new@example.com',
      name: 'New User',
      password: 'Coffee4ever!',
    });

    expect(hasher.hash).toHaveBeenCalledWith('Coffee4ever!');
    expect(users.create).toHaveBeenCalledWith({
      email: 'new@example.com',
      name: 'New User',
      passwordHash: 'hashed(Coffee4ever!)',
    });
    expect(tokens.sign).toHaveBeenCalledWith({ sub: 'new', email: 'new@example.com' });
    expect(result.accessToken).toBe('signed.jwt.token');
    expect(result.user).not.toHaveProperty('passwordHash');
  });

  it('rejects a duplicate email before hashing (no wasted bcrypt work)', async () => {
    const { users, hasher, tokens } = fakes();
    users.findByEmail.mockResolvedValue(existingUser);

    await expect(
      new SignUpUseCase(users, hasher, tokens).execute({
        email: 'jane@example.com',
        name: 'Jane',
        password: 'Coffee4ever!',
      }),
    ).rejects.toBeInstanceOf(EmailAlreadyExistsException);
    expect(hasher.hash).not.toHaveBeenCalled();
    expect(users.create).not.toHaveBeenCalled();
  });

  it('propagates the repository duplicate-key mapping (concurrent sign-up race)', async () => {
    const { users, hasher, tokens } = fakes();
    users.findByEmail.mockResolvedValue(null);
    users.create.mockRejectedValue(new EmailAlreadyExistsException());

    await expect(
      new SignUpUseCase(users, hasher, tokens).execute({
        email: 'race@example.com',
        name: 'Racer',
        password: 'Coffee4ever!',
      }),
    ).rejects.toBeInstanceOf(EmailAlreadyExistsException);
    expect(tokens.sign).not.toHaveBeenCalled();
  });
});

describe('SignInUseCase', () => {
  it('valid credentials → token + public user', async () => {
    const { users, hasher, tokens } = fakes();
    users.findByEmail.mockResolvedValue(existingUser);
    hasher.compare.mockResolvedValue(true);

    const result = await new SignInUseCase(users, hasher, tokens).execute({
      email: 'jane@example.com',
      password: 'Coffee4ever!',
    });

    expect(hasher.compare).toHaveBeenCalledWith('Coffee4ever!', 'stored-hash');
    expect(tokens.sign).toHaveBeenCalledWith({ sub: 'u1', email: 'jane@example.com' });
    expect(result.user).toEqual(existingUser.toPublic());
  });

  it('wrong password → InvalidCredentialsException, no token', async () => {
    const { users, hasher, tokens } = fakes();
    users.findByEmail.mockResolvedValue(existingUser);
    hasher.compare.mockResolvedValue(false);

    await expect(
      new SignInUseCase(users, hasher, tokens).execute({ email: 'jane@example.com', password: 'nope' }),
    ).rejects.toBeInstanceOf(InvalidCredentialsException);
    expect(tokens.sign).not.toHaveBeenCalled();
  });

  it('unknown email → SAME exception AND bcrypt still runs (no timing leak)', async () => {
    const { users, hasher, tokens } = fakes();
    users.findByEmail.mockResolvedValue(null);
    hasher.compare.mockResolvedValue(false);

    await expect(
      new SignInUseCase(users, hasher, tokens).execute({ email: 'ghost@example.com', password: 'x' }),
    ).rejects.toBeInstanceOf(InvalidCredentialsException);
    // Compared against a dummy hash, so the response takes as long as a real check.
    expect(hasher.compare).toHaveBeenCalledTimes(1);
    expect(hasher.compare.mock.calls[0]![1]).toBe('hashed(' + hasher.hash.mock.calls[0]![0] + ')');
  });

  it('computes the dummy hash once and reuses it', async () => {
    const { users, hasher, tokens } = fakes();
    users.findByEmail.mockResolvedValue(null);
    hasher.compare.mockResolvedValue(false);
    const useCase = new SignInUseCase(users, hasher, tokens);

    for (let i = 0; i < 3; i++) {
      await useCase.execute({ email: 'ghost@example.com', password: 'x' }).catch(() => undefined);
    }
    expect(hasher.hash).toHaveBeenCalledTimes(1);
    expect(hasher.compare).toHaveBeenCalledTimes(3);
  });
});
