import { randomUUID } from 'node:crypto';
import { Inject, Injectable, Logger } from '@nestjs/common';
import { SignInCommand } from '@modules/auth/application/commands/sign-in.command';
import {
  PASSWORD_HASHER,
  PasswordHasher,
} from '@modules/auth/application/ports/password-hasher.port';
import {
  USER_REPOSITORY,
  UserRepository,
} from '@modules/users/domain/repositories/user.repository';
import { TOKEN_SERVICE, TokenService } from '@shared/auth/token-service.port';
import { InvalidCredentialsException } from '@shared/domain/exceptions/domain.exception';

@Injectable()
export class SignInUseCase {
  private readonly logger = new Logger(SignInUseCase.name);
  private dummyHash?: Promise<string>;

  constructor(
    @Inject(USER_REPOSITORY) private readonly users: UserRepository,
    @Inject(PASSWORD_HASHER) private readonly hasher: PasswordHasher,
    @Inject(TOKEN_SERVICE) private readonly tokens: TokenService,
  ) {}

  async execute(command: SignInCommand) {
    const user = await this.users.findByEmail(command.email);

    // Always pay the bcrypt cost, even for unknown emails, so response time
    // doesn't reveal which emails are registered.
    const hash = user?.passwordHash ?? (await this.getDummyHash());
    const valid = await this.hasher.compare(command.password, hash);

    if (!user || !valid) {
      // Security audit trail: lets us spot brute-force attempts on one account.
      // PRODUCTION: hash the email (e.g. SHA-256) — raw emails are personal data.
      this.logger.warn({
        event: 'auth.signin_failed',
        email: command.email,
        reason: user ? 'bad_password' : 'unknown_email',
      });
      throw new InvalidCredentialsException();
    }

    const accessToken = await this.tokens.sign({
      sub: user.id,
      email: user.email,
    });
    this.logger.log({ event: 'auth.signed_in', userId: user.id });

    return { accessToken, user: user.toPublic() };
  }

  private getDummyHash(): Promise<string> {
    this.dummyHash ??= this.hasher.hash(randomUUID());
    return this.dummyHash;
  }
}
