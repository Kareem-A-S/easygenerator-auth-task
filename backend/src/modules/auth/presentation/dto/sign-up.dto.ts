import { ApiProperty } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import {
  IsEmail,
  IsString,
  Matches,
  MaxLength,
  MinLength,
} from 'class-validator';
import {
  normalizeEmail,
  PASSWORD_MAX_LENGTH,
  PASSWORD_MIN_LENGTH,
  PASSWORD_RULES,
  NAME_PATTERN,
  normalizeName,
} from '@modules/auth/presentation/dto/auth-field.rules';

/** HTTP request shape for sign-up. Rules mirror the frontend zod schema exactly. */
export class SignUpDto {
  @ApiProperty({ example: 'jane@example.com', maxLength: 254 })
  @Transform(normalizeEmail)
  @IsEmail({}, { message: 'Email must be a valid email address' })
  @MaxLength(254, { message: 'Email must be at most 254 characters' })
  email!: string;

  @ApiProperty({
    example: 'Jane Doe',
    minLength: 3,
    maxLength: 100,
    description: 'Letters only (any alphabet), single spaces between words.',
  })
  @Transform(normalizeName)
  @IsString({ message: 'Name must be a string' })
  @MinLength(3, { message: 'Name must be at least 3 characters' })
  @MaxLength(100, { message: 'Name must be at most 100 characters' })
  @Matches(NAME_PATTERN, {
    message: 'Name can only contain letters and single spaces between words',
  })
  name!: string;

  @ApiProperty({
    example: 'S3cure!pass',
    minLength: PASSWORD_MIN_LENGTH,
    maxLength: PASSWORD_MAX_LENGTH,
    description:
      'At least 8 characters, with at least one letter, one number and one special character.',
  })
  @IsString({ message: 'Password must be a string' })
  @MinLength(PASSWORD_MIN_LENGTH, {
    message: `Password must be at least ${PASSWORD_MIN_LENGTH} characters`,
  })
  // bcrypt silently ignores everything after 72 bytes.
  @MaxLength(PASSWORD_MAX_LENGTH, {
    message: `Password must be at most ${PASSWORD_MAX_LENGTH} characters`,
  })
  @Matches(PASSWORD_RULES.letter, {
    message: 'Password must contain at least one letter',
  })
  @Matches(PASSWORD_RULES.number, {
    message: 'Password must contain at least one number',
  })
  @Matches(PASSWORD_RULES.special, {
    message: 'Password must contain at least one special character',
  })
  password!: string;
}
