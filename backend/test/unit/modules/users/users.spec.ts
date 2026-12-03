import { GetProfileUseCase } from '@modules/users/application/use-cases/get-profile.use-case';
import { User } from '@modules/users/domain/entities/user.entity';
import type { UserRepository } from '@modules/users/domain/repositories/user.repository';
import { MongoUserRepository } from '@modules/users/infrastructure/persistence/mongo-user.repository';
import {
  EmailAlreadyExistsException,
  UserNotFoundException,
} from '@shared/domain/exceptions/domain.exception';

describe('User entity', () => {
  it('normalises email (trim + lowercase) and name (trim)', () => {
    const user = User.create({ id: '1', email: '  Jane@Example.COM ', name: '  Jane Doe ', passwordHash: 'h' });
    expect(user.email).toBe('jane@example.com');
    expect(user.name).toBe('Jane Doe');
  });

  it('toPublic() never exposes the password hash', () => {
    const user = User.create({ id: '1', email: 'a@b.co', name: 'Jane', passwordHash: 'secret-hash' });
    expect(user.toPublic()).toEqual({ id: '1', email: 'a@b.co', name: 'Jane', createdAt: user.createdAt });
    expect(JSON.stringify(user.toPublic())).not.toContain('secret-hash');
  });
});

describe('GetProfileUseCase', () => {
  const repo = (found: User | null): UserRepository => ({
    findByEmail: jest.fn(),
    findById: jest.fn(async () => found),
    create: jest.fn(),
  });

  it('returns the public profile', async () => {
    const user = User.create({ id: '1', email: 'a@b.co', name: 'Jane', passwordHash: 'h' });
    await expect(new GetProfileUseCase(repo(user)).execute('1')).resolves.toEqual(user.toPublic());
  });

  it('missing user → UserNotFoundException', async () => {
    await expect(new GetProfileUseCase(repo(null)).execute('1')).rejects.toBeInstanceOf(
      UserNotFoundException,
    );
  });
});

describe('MongoUserRepository', () => {
  const doc = {
    _id: { toString: () => '6750a1f0c2b9e4a1d3f0a9b1' },
    email: 'jane@example.com',
    name: 'Jane',
    passwordHash: 'h',
    createdAt: new Date(),
  };

  function modelMock() {
    return {
      findOne: jest.fn(() => ({ exec: async () => doc })),
      findById: jest.fn(() => ({ exec: async () => doc })),
      create: jest.fn(async () => doc),
    };
  }

  it('queries by normalised email using a plain string filter (no operators)', async () => {
    const model = modelMock();
    await new MongoUserRepository(model as never).findByEmail('  Jane@Example.com ');
    expect(model.findOne).toHaveBeenCalledWith({ email: 'jane@example.com' });
  });

  it('malformed id → null without querying (no CastError → no 500)', async () => {
    const model = modelMock();
    await expect(new MongoUserRepository(model as never).findById('not-an-id')).resolves.toBeNull();
    expect(model.findById).not.toHaveBeenCalled();
  });

  it('maps Mongo duplicate-key error (E11000) to EmailAlreadyExistsException', async () => {
    const model = modelMock();
    model.create.mockRejectedValue(Object.assign(new Error('E11000 duplicate key'), { code: 11000 }));
    await expect(
      new MongoUserRepository(model as never).create({ email: 'a@b.co', name: 'Jane', passwordHash: 'h' }),
    ).rejects.toBeInstanceOf(EmailAlreadyExistsException);
  });

  it('re-throws any other database error untouched', async () => {
    const model = modelMock();
    const failure = new Error('connection lost');
    model.create.mockRejectedValue(failure);
    await expect(
      new MongoUserRepository(model as never).create({ email: 'a@b.co', name: 'Jane', passwordHash: 'h' }),
    ).rejects.toBe(failure);
  });
});
