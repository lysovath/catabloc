import { ApiProperty } from '@nestjs/swagger';

export class UserProfileDto {
  @ApiProperty({ example: 1 })
  id!: number;

  @ApiProperty({ example: 'retrocat@catabloc.com' })
  email!: string;

  @ApiProperty({ example: 'pixel_coder' })
  username!: string;

  @ApiProperty({ example: 'STUDENT', enum: ['ADMIN', 'STUDENT', 'TEACHER'] })
  role!: string;

  @ApiProperty({ example: true })
  isEmailVerified!: boolean;

  @ApiProperty({ example: 150 })
  xp!: number;

  @ApiProperty({ example: 5 })
  streak!: number;

  @ApiProperty({ example: 2 })
  level!: number;

  @ApiProperty({ example: '2026-09-27T06:28:28.000Z' })
  createdAt!: Date;

  @ApiProperty({ example: '2026-09-27T06:28:28.000Z' })
  updatedAt!: Date;
}

export class SignUpResponseDto {
  @ApiProperty({
    example:
      'If this email is eligible for registration, a verification code has been sent to your email.',
  })
  message!: string;

  @ApiProperty({ example: 'retrocat@catabloc.com' })
  email!: string;
}

export class MessageResponseDto {
  @ApiProperty({ example: 'Email verified successfully! You may now sign in.' })
  message!: string;
}

export class SignInResponseDto {
  @ApiProperty({
    example: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...',
    description: 'JWT Bearer Access Token',
  })
  accessToken!: string;

  @ApiProperty({ type: () => UserProfileDto })
  user!: UserProfileDto;
}
