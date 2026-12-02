import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { isValidObjectId, Model } from 'mongoose';
import { User } from '@modules/users/domain/entities/user.entity';
import {
  CreateUserInput,
  UserRepository,
} from '@modules/users/domain/repositories/user.repository';
import {
  UserDocument,
  UserModel,
} from '@modules/users/infrastructure/persistence/schemas/user.schema';
import { EmailAlreadyExistsException } from '@shared/domain/exceptions/domain.exception';

const DUPLICATE_KEY_ERROR = 11000;

function isDuplicateKeyError(error: unknown): boolean {
  return (
    typeof error === 'object' &&
    error !== null &&
    (error as { code?: unknown }).code === DUPLICATE_KEY_ERROR
  );
}

/**
 * Queries are only ever built from typed primitives — request bodies are never
 * spread into a filter (plus `sanitizeFilter` globally as a second layer).
 */
@Injectable()
export class MongoUserRepository implements UserRepository {
  constructor(
    @InjectModel(UserModel.name) private readonly model: Model<UserModel>,
  ) {}

  async findByEmail(email: string): Promise<User | null> {
    const doc = await this.model
      .findOne({ email: email.toLowerCase().trim() })
      .exec();
    return doc ? this.toDomain(doc) : null;
  }

  async findById(id: string): Promise<User | null> {
    // A malformed id would otherwise throw a CastError and surface as a 500.
    if (!isValidObjectId(id)) {
      return null;
    }
    const doc = await this.model.findById(id).exec();
    return doc ? this.toDomain(doc) : null;
  }

  async create(input: CreateUserInput): Promise<User> {
    try {
      const doc = await this.model.create({
        email: input.email.toLowerCase().trim(),
        name: input.name.trim(),
        passwordHash: input.passwordHash,
      });
      return this.toDomain(doc);
    } catch (error) {
      // Two concurrent sign-ups with the same email: the unique index wins.
      if (isDuplicateKeyError(error)) {
        throw new EmailAlreadyExistsException();
      }
      throw error;
    }
  }

  private toDomain(doc: UserDocument): User {
    return User.create({
      id: doc._id.toString(),
      email: doc.email,
      name: doc.name,
      passwordHash: doc.passwordHash,
      createdAt: doc.createdAt,
    });
  }
}
