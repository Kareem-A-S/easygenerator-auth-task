import { Controller, Get, Req, UseGuards } from '@nestjs/common';
import { Request } from 'express';
import { GetProfileUseCase } from '@modules/users/application/use-cases/get-profile.use-case';
import { JwtAuthGuard } from '@shared/auth/jwt-auth.guard';

type AuthenticatedRequest = Request & {
  user: { userId: string; email: string };
};

@Controller('users')
export class UsersController {
  constructor(private readonly getProfile: GetProfileUseCase) {}

  /** Protected endpoint — requires Bearer JWT */
  @Get('me')
  @UseGuards(JwtAuthGuard)
  me(@Req() req: AuthenticatedRequest) {
    return this.getProfile.execute(req.user.userId);
  }
}
