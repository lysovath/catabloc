import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import {
  IsNotEmpty,
  IsOptional,
  IsString,
  Matches,
  MaxLength,
  MinLength,
} from 'class-validator';
import { TeacherSummaryDto } from './classes.dto.js';

export class CreateClassDto {
  @ApiProperty({
    example: 'Intro to Algorithms - Fall 2026',
    description: 'Classroom name',
    maxLength: 100,
  })
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim() : value,
  )
  @IsString({ message: 'name must be a string' })
  @IsNotEmpty({ message: 'name should not be empty' })
  @MaxLength(100, { message: 'name cannot exceed 100 characters' })
  name!: string;

  @ApiPropertyOptional({
    example: 'Beginner algorithm class using Catabloc',
    nullable: true,
    description: 'Optional classroom description',
    maxLength: 500,
  })
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim() : value,
  )
  @IsOptional()
  @IsString({ message: 'description must be a string' })
  @MaxLength(500, { message: 'description cannot exceed 500 characters' })
  description?: string | null;

  @ApiPropertyOptional({
    example: 'ALGO2026',
    description:
      'Optional unique classroom code (3-20 uppercase alphanumeric, underscore, or dash). Auto-generated if omitted.',
    minLength: 3,
    maxLength: 20,
  })
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim().toUpperCase() : value,
  )
  @IsOptional()
  @IsString({ message: 'code must be a string' })
  @MinLength(3, { message: 'code must be at least 3 characters long' })
  @MaxLength(20, { message: 'code cannot exceed 20 characters' })
  @Matches(/^[A-Z0-9_-]+$/, {
    message:
      'code can only contain alphanumeric characters, underscores, and dashes',
  })
  code?: string;
}

export class UpdateClassDto {
  @ApiPropertyOptional({
    example: 'Intro to Algorithms - Spring 2027',
    description: 'Updated classroom name',
    maxLength: 100,
  })
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim() : value,
  )
  @IsOptional()
  @IsString({ message: 'name must be a string' })
  @IsNotEmpty({ message: 'name should not be empty' })
  @MaxLength(100, { message: 'name cannot exceed 100 characters' })
  name?: string;

  @ApiPropertyOptional({
    example: 'Updated curriculum notes',
    nullable: true,
    description: 'Updated classroom description (pass null to clear)',
    maxLength: 500,
  })
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim() : value,
  )
  @IsOptional()
  @IsString({ message: 'description must be a string' })
  @MaxLength(500, { message: 'description cannot exceed 500 characters' })
  description?: string | null;
}

export class TeacherClassResponseDto {
  @ApiProperty({ example: 1, description: 'Classroom ID' })
  id!: number;

  @ApiProperty({
    example: 'Intro to Algorithms - Fall 2026',
    description: 'Classroom name',
  })
  name!: string;

  @ApiPropertyOptional({
    example: 'Beginner algorithm class using Catabloc',
    nullable: true,
    description: 'Classroom description',
  })
  description!: string | null;

  @ApiProperty({
    example: 'K7M9P2Q4',
    description: 'Unique classroom code',
  })
  code!: string;

  @ApiProperty({ example: 3, description: 'Owner teacher user ID' })
  teacherId!: number;

  @ApiProperty({ type: TeacherSummaryDto, description: 'Teacher summary' })
  teacher!: TeacherSummaryDto;

  @ApiProperty({ example: 12, description: 'Number of enrolled students' })
  studentCount!: number;

  @ApiProperty({ example: 4, description: 'Number of tasks in this classroom' })
  taskCount!: number;

  @ApiProperty({
    example: 2,
    description: 'Number of invitation links created for this classroom',
  })
  invitationCount!: number;

  @ApiProperty({ example: '2026-12-04T15:00:00.000Z' })
  createdAt!: Date;

  @ApiProperty({ example: '2026-12-04T15:00:00.000Z' })
  updatedAt!: Date;
}

export class EnrolledStudentSummaryDto {
  @ApiProperty({ example: 10, description: 'Student user ID' })
  id!: number;

  @ApiProperty({ example: 'code_cat', description: 'Student username' })
  username!: string;

  @ApiProperty({
    example: 'student@catabloc.com',
    description: 'Student email',
  })
  email!: string;

  @ApiProperty({
    example: '2026-12-04T15:05:00.000Z',
    description: 'Enrollment timestamp',
  })
  enrolledAt!: Date;
}

export class TeacherClassDetailDto extends TeacherClassResponseDto {
  @ApiProperty({
    type: [EnrolledStudentSummaryDto],
    description: 'Students currently enrolled in this classroom',
  })
  students!: EnrolledStudentSummaryDto[];
}

export class DeleteClassResponseDto {
  @ApiProperty({ example: true, description: 'Deletion confirmation flag' })
  deleted!: boolean;

  @ApiProperty({ example: 1, description: 'Deleted classroom ID' })
  id!: number;
}
