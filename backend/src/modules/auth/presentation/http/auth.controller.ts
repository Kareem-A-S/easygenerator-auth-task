import { Body, Controller, HttpCode, HttpStatus, Post } from '@nestjs/common';
import { SignInUseCase } from '@modules/auth/application/use-cases/sign-in.use-case';
import { SignUpUseCase } from '@modules/auth/application/use-cases/sign-up.use-case';
import { SignInDto } from '@modules/auth/presentation/dto/sign-in.dto';
import { SignUpDto } from '@modules/auth/presentation/dto/sign-up.dto';

@Controller('auth')
export class AuthController {
  constructor(
    private readonly signUpUseCase: SignUpUseCase,
    private readonly signInUseCase: SignInUseCase,
  ) {}

  @Post('signup')
  signUp(@Body() dto: SignUpDto) {
    return this.signUpUseCase.execute({
      email: dto.email,
      name: dto.name,
      password: dto.password,
    });
  }

  @Post('signin')
  @HttpCode(HttpStatus.OK)
  signIn(@Body() dto: SignInDto) {
    return this.signInUseCase.execute({
      email: dto.email,
      password: dto.password,
    });
  }
}
