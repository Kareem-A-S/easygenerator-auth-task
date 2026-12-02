import { Controller, Get, UseGuards } from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiCookieAuth,
  ApiOkResponse,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import { GetProfileUseCase } from '@modules/users/application/use-cases/get-profile.use-case';
import { UserResponseDto } from '@modules/users/presentation/dto/user-response.dto';
import { AUTH_COOKIE_NAME } from '@shared/auth/auth.constants';
import {
  AuthenticatedUser,
  CurrentUser,
} from '@shared/auth/current-user.decorator';
import { JwtAuthGuard } from '@shared/auth/jwt-auth.guard';
import { ErrorResponseDto } from '@shared/http/error-response.dto';

@ApiTags('users')
@Controller('users')
export class UsersController {
  constructor(private readonly getProfile: GetProfileUseCase) {}

  /** Protected endpoint: requires the auth cookie (or a Bearer token). */
  @Get('me')
  @UseGuards(JwtAuthGuard)
  @ApiCookieAuth(AUTH_COOKIE_NAME)
  @ApiBearerAuth()
  @ApiOkResponse({ type: UserResponseDto })
  @ApiUnauthorizedResponse({ type: ErrorResponseDto })
  me(@CurrentUser() user: AuthenticatedUser): Promise<UserResponseDto> {
    return this.getProfile.execute(user.userId);
  }
}
