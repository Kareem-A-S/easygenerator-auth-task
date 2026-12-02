import {
  Body,
  Controller,
  HttpCode,
  HttpStatus,
  Post,
  Res,
} from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiConflictResponse,
  ApiCreatedResponse,
  ApiNoContentResponse,
  ApiOkResponse,
  ApiTags,
  ApiTooManyRequestsResponse,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { Response } from 'express';
import { SignInUseCase } from '@modules/auth/application/use-cases/sign-in.use-case';
import { SignUpUseCase } from '@modules/auth/application/use-cases/sign-up.use-case';
import { SignInDto } from '@modules/auth/presentation/dto/sign-in.dto';
import { SignUpDto } from '@modules/auth/presentation/dto/sign-up.dto';
import { AuthResponseDto } from '@modules/users/presentation/dto/user-response.dto';
import { AuthCookieService } from '@shared/auth/auth-cookie.service';
import { ErrorResponseDto } from '@shared/http/error-response.dto';

const ONE_MINUTE_MS = 60_000;

/** Stricter than the global limit: these endpoints are brute-force targets. */
export const SIGN_IN_THROTTLE = { default: { limit: 5, ttl: ONE_MINUTE_MS } };
export const SIGN_UP_THROTTLE = { default: { limit: 3, ttl: ONE_MINUTE_MS } };

@ApiTags('auth')
@ApiTooManyRequestsResponse({ type: ErrorResponseDto })
@Controller('auth')
export class AuthController {
  constructor(
    private readonly signUpUseCase: SignUpUseCase,
    private readonly signInUseCase: SignInUseCase,
    private readonly authCookie: AuthCookieService,
  ) {}

  @Post('signup')
  @Throttle(SIGN_UP_THROTTLE)
  @ApiCreatedResponse({
    type: AuthResponseDto,
    description: 'Account created; sets the httpOnly `access_token` cookie.',
  })
  @ApiBadRequestResponse({ type: ErrorResponseDto })
  @ApiConflictResponse({ type: ErrorResponseDto })
  async signUp(
    @Body() dto: SignUpDto,
    @Res({ passthrough: true }) res: Response,
  ): Promise<AuthResponseDto> {
    const { accessToken, user } = await this.signUpUseCase.execute(dto);
    this.authCookie.set(res, accessToken);
    return { user };
  }

  @Post('signin')
  @HttpCode(HttpStatus.OK)
  @Throttle(SIGN_IN_THROTTLE)
  @ApiOkResponse({
    type: AuthResponseDto,
    description: 'Signed in; sets the httpOnly `access_token` cookie.',
  })
  @ApiBadRequestResponse({ type: ErrorResponseDto })
  @ApiUnauthorizedResponse({ type: ErrorResponseDto })
  async signIn(
    @Body() dto: SignInDto,
    @Res({ passthrough: true }) res: Response,
  ): Promise<AuthResponseDto> {
    const { accessToken, user } = await this.signInUseCase.execute(dto);
    this.authCookie.set(res, accessToken);
    return { user };
  }

  /** Idempotent and unguarded, so an expired session can still clear its cookie. */
  @Post('logout')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiNoContentResponse({ description: 'Clears the auth cookie.' })
  logout(@Res({ passthrough: true }) res: Response): void {
    this.authCookie.clear(res);
  }
}
