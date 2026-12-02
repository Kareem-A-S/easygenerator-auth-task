import { ApiProperty } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsEmail, IsString, MaxLength, MinLength } from 'class-validator';
import {
  normalizeEmail,
  PASSWORD_MAX_LENGTH,
} from '@modules/auth/presentation/dto/auth-field.rules';

/**
 * HTTP request shape for sign-in. Complexity rules are intentionally NOT
 * enforced here: they'd leak the policy and add nothing to security.
 */
export class SignInDto {
  @ApiProperty({ example: 'jane@example.com' })
  @Transform(normalizeEmail)
  @IsEmail({}, { message: 'Email must be a valid email address' })
  @MaxLength(254, { message: 'Email must be at most 254 characters' })
  email!: string;

  @ApiProperty({ example: 'S3cure!pass' })
  @IsString({ message: 'Password must be a string' })
  @MinLength(1, { message: 'Password is required' })
  // Caps the bcrypt work an anonymous caller can trigger.
  @MaxLength(PASSWORD_MAX_LENGTH, {
    message: `Password must be at most ${PASSWORD_MAX_LENGTH} characters`,
  })
  password!: string;
}
