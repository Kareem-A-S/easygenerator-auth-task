import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { GetProfileUseCase } from '@modules/users/application/use-cases/get-profile.use-case';
import { USER_REPOSITORY } from '@modules/users/domain/repositories/user.repository';
import { MongoUserRepository } from '@modules/users/infrastructure/persistence/mongo-user.repository';
import {
  UserModel,
  UserSchema,
} from '@modules/users/infrastructure/persistence/schemas/user.schema';
import { UsersController } from '@modules/users/presentation/http/users.controller';
import { JwtAuthModule } from '@shared/auth/jwt-auth.module';

@Module({
  imports: [
    MongooseModule.forFeature([{ name: UserModel.name, schema: UserSchema }]),
    JwtAuthModule,
  ],
  controllers: [UsersController],
  providers: [
    GetProfileUseCase,
    { provide: USER_REPOSITORY, useClass: MongoUserRepository },
  ],
  exports: [USER_REPOSITORY, MongooseModule],
})
export class UsersModule {}
