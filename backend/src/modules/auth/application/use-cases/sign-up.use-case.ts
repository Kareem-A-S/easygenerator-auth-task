import { Inject, Injectable, Logger } from '@nestjs/common';
import { SignUpCommand } from '@modules/auth/application/commands/sign-up.command';
import {
  PASSWORD_HASHER,
  PasswordHasher,
} from '@modules/auth/application/ports/password-hasher.port';
import {
  USER_REPOSITORY,
  UserRepository,
} from '@modules/users/domain/repositories/user.repository';
import { TOKEN_SERVICE, TokenService } from '@shared/auth/token-service.port';
import { EmailAlreadyExistsException } from '@shared/domain/exceptions/domain.exception';

@Injectable()
export class SignUpUseCase {
  private readonly logger = new Logger(SignUpUseCase.name);

  constructor(
    @Inject(USER_REPOSITORY) private readonly users: UserRepository,
    @Inject(PASSWORD_HASHER) private readonly hasher: PasswordHasher,
    @Inject(TOKEN_SERVICE) private readonly tokens: TokenService,
  ) {}

  async execute(command: SignUpCommand) {
    // Fast path for a friendly error. The unique index is the real guarantee:
    // the repository maps a concurrent duplicate insert to the same exception.
    if (await this.users.findByEmail(command.email)) {
      throw new EmailAlreadyExistsException();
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
    this.logger.log({ event: 'auth.signed_up', userId: user.id });

    return { accessToken, user: user.toPublic() };
  }
}
