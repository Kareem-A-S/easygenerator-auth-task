import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

class FieldErrorDto {
  @ApiProperty({ example: 'password' })
  field!: string;

  @ApiProperty({ example: ['Password must contain at least one number'] })
  messages!: string[];
}

/** Swagger description of the uniform error body produced by AllExceptionsFilter. */
export class ErrorResponseDto {
  @ApiProperty({ example: 400 })
  statusCode!: number;

  @ApiProperty({ example: 'VALIDATION_ERROR' })
  code!: string;

  @ApiProperty({ example: 'Validation failed' })
  message!: string;

  @ApiPropertyOptional({ type: [FieldErrorDto] })
  details?: FieldErrorDto[];

  @ApiProperty({ example: '/api/auth/signup' })
  path!: string;

  @ApiProperty({ example: '2026-12-02T10:00:00.000Z' })
  timestamp!: string;

  @ApiPropertyOptional({ example: '3f1c2b9e-6a8d-4a57-9d0e-1b2c3d4e5f60' })
  requestId?: string;
}
