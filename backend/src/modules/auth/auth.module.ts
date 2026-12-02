import { Module } from '@nestjs/common';
import { PASSWORD_HASHER } from '@modules/auth/application/ports/password-hasher.port';
import { SignInUseCase } from '@modules/auth/application/use-cases/sign-in.use-case';
import { SignUpUseCase } from '@modules/auth/application/use-cases/sign-up.use-case';
import { BcryptPasswordHasher } from '@modules/auth/infrastructure/bcrypt-password.hasher';
import { AuthController } from '@modules/auth/presentation/http/auth.controller';
import { UsersModule } from '@modules/users/users.module';
import { JwtAuthModule } from '@shared/auth/jwt-auth.module';

@Module({
  imports: [UsersModule, JwtAuthModule],
  controllers: [AuthController],
  providers: [
    SignUpUseCase,
    SignInUseCase,
    { provide: PASSWORD_HASHER, useClass: BcryptPasswordHasher },
  ],
})
export class AuthModule {}
