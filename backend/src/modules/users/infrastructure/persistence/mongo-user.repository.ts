import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { User } from '@modules/users/domain/entities/user.entity';
import {
  CreateUserInput,
  UserRepository,
} from '@modules/users/domain/repositories/user.repository';
import { UserModel } from '@modules/users/infrastructure/persistence/schemas/user.schema';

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
    const doc = await this.model.findById(id).exec();
    return doc ? this.toDomain(doc) : null;
  }

  async create(input: CreateUserInput): Promise<User> {
    const doc = await this.model.create({
      email: input.email.toLowerCase().trim(),
      name: input.name.trim(),
      passwordHash: input.passwordHash,
    });

    return this.toDomain(doc);
  }

  private toDomain(
    doc: UserModel & { _id: { toString(): string }; createdAt: Date },
  ): User {
    return User.create({
      id: doc._id.toString(),
      email: doc.email,
      name: doc.name,
      passwordHash: doc.passwordHash,
      createdAt: doc.createdAt,
    });
  }
}
