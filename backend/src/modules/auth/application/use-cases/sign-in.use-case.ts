import { Inject, Injectable } from '@nestjs/common';
import { SignInCommand } from '@modules/auth/application/commands/sign-in.command';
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
import { UnauthorizedDomainException } from '@shared/domain/exceptions/domain.exception';

@Injectable()
export class SignInUseCase {
  constructor(
    @Inject(USER_REPOSITORY) private readonly users: UserRepository,
    @Inject(PASSWORD_HASHER) private readonly hasher: PasswordHasher,
    @Inject(TOKEN_SERVICE) private readonly tokens: TokenService,
  ) {}

  async execute(command: SignInCommand) {
    const user = await this.users.findByEmail(command.email);
    if (!user) {
      throw new UnauthorizedDomainException();
    }

    const valid = await this.hasher.compare(
      command.password,
      user.passwordHash,
    );
    if (!valid) {
      throw new UnauthorizedDomainException();
    }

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
