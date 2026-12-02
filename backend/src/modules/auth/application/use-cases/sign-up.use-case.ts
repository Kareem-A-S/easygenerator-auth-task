import { Inject, Injectable } from '@nestjs/common';
import { SignUpCommand } from '@modules/auth/application/commands/sign-up.command';
import {
  PASSWORD_HASHER,
  PasswordHasher,
} from '@modules/auth/application/ports/password-hasher.port';
import {
  USER_REPOSITORY,
  UserRepository,
} from '@modules/users/domain/repositories/user.repository';
import {
  TOKEN_SERVICE,
  TokenService,
} from '@shared/auth/token-service.port';
import { ConflictException } from '@shared/domain/exceptions/domain.exception';

@Injectable()
export class SignUpUseCase {
  constructor(
    @Inject(USER_REPOSITORY) private readonly users: UserRepository,
    @Inject(PASSWORD_HASHER) private readonly hasher: PasswordHasher,
    @Inject(TOKEN_SERVICE) private readonly tokens: TokenService,
  ) {}

  async execute(command: SignUpCommand) {
    const existing = await this.users.findByEmail(command.email);
    if (existing) {
      throw new ConflictException('A user with this email already exists');
    }

    const passwordHash = await this.hasher.hash(command.password);
    const user = await this.users.create({
      email: command.email,
      name: command.name,
      passwordHash,
    });

    const accessToken = await this.tokens.sign({
      sub: user.id,
      email: user.email,
    });

    return {
      accessToken,
      user: user.toPublic(),
    };
  }
}
