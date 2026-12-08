import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsDateString, IsOptional } from 'class-validator';
import { TeacherSummaryDto } from './classes.dto.js';

export class CreateClassInvitationDto {
  @ApiPropertyOptional({
    example: '2027-01-01T00:00:00.000Z',
    nullable: true,
    description:
      'Optional ISO-8601 expiration timestamp. Omit or pass null for a never-expiring invitation link.',
  })
  @IsOptional()
  @IsDateString(
    {},
    { message: 'expiresAt must be a valid ISO-8601 date string' },
  )
  expiresAt?: string | null;
}

export class ClassInvitationResponseDto {
  @ApiProperty({ example: 1, description: 'Invitation ID' })
  id!: number;

  @ApiProperty({
    example: '550e8400-e29b-41d4-a716-446655440000',
    description: 'UUIDv4 invitation token',
  })
  token!: string;

  @ApiProperty({
    example: 'http://localhost:5173/join/550e8400-e29b-41d4-a716-446655440000',
    description: 'Constructed frontend invitation URL',
  })
  inviteUrl!: string;

  @ApiProperty({ example: 1, description: 'Classroom ID' })
  classId!: number;

  @ApiProperty({ example: 3, description: 'User ID of the creator' })
  createdById!: number;

  @ApiPropertyOptional({
    example: '2027-01-01T00:00:00.000Z',
    nullable: true,
    description: 'Expiration timestamp, or null if the link never expires',
  })
  expiresAt!: Date | null;

  @ApiProperty({
    example: false,
    description: 'Whether the invitation link has expired',
  })
  isExpired!: boolean;

  @ApiProperty({
    example: '2026-12-01T14:00:00.000Z',
    description: 'Creation timestamp',
  })
  createdAt!: Date;
}

export class InvitationPreviewResponseDto {
  @ApiProperty({
    example: '550e8400-e29b-41d4-a716-446655440000',
    description: 'UUIDv4 invitation token',
  })
  token!: string;

  @ApiProperty({ example: 1, description: 'Classroom ID' })
  classId!: number;

  @ApiProperty({
    example: 'Intro to Algorithms - Fall 2026',
    description: 'Classroom name',
  })
  className!: string;

  @ApiPropertyOptional({
    example: 'Beginner algorithm class using Catabloc',
    nullable: true,
    description: 'Classroom description',
  })
  classDescription!: string | null;

  @ApiProperty({
    type: TeacherSummaryDto,
    description: 'Classroom teacher summary',
  })
  teacher!: TeacherSummaryDto;

  @ApiPropertyOptional({
    example: '2027-01-01T00:00:00.000Z',
    nullable: true,
    description: 'Expiration timestamp, or null if never-expiring',
  })
  expiresAt!: Date | null;

  @ApiProperty({
    example: false,
    description: 'Whether the authenticated user is already enrolled',
  })
  alreadyEnrolled!: boolean;
}

export class JoinClassResponseDto {
  @ApiProperty({ example: 1, description: 'Joined classroom ID' })
  classId!: number;

  @ApiProperty({
    example: 'Intro to Algorithms - Fall 2026',
    description: 'Joined classroom name',
  })
  className!: string;

  @ApiProperty({
    example: '2026-12-01T14:05:00.000Z',
    description: 'Enrollment timestamp',
  })
  enrolledAt!: Date;

  @ApiProperty({
    example: false,
    description: 'True if the user was already enrolled prior to this request',
  })
  alreadyEnrolled!: boolean;
}

export class RevokeClassInvitationResponseDto {
  @ApiProperty({ example: true, description: 'Deletion confirmation flag' })
  deleted!: boolean;

  @ApiProperty({ example: 1, description: 'Deleted invitation ID' })
  id!: number;
}
