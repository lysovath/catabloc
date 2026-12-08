import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class TeacherSummaryDto {
  @ApiProperty({ example: 3, description: 'Teacher User ID' })
  id!: number;

  @ApiProperty({ example: 'professor_cat', description: 'Teacher username' })
  username!: string;
}

export class ClassSummaryDto {
  @ApiProperty({ example: 1, description: 'Class ID' })
  id!: number;

  @ApiProperty({ example: 'Intro to Algorithms - Fall 2026', description: 'Class Name' })
  name!: string;

  @ApiPropertyOptional({ example: 'Beginner algorithm class using Catabloc', description: 'Class description' })
  description?: string | null;

  @ApiProperty({ type: TeacherSummaryDto, description: 'Assigned teacher details' })
  teacher!: TeacherSummaryDto;

  @ApiProperty({ example: 5, description: 'Total assigned tasks for this class' })
  totalTasksAssigned!: number;

  @ApiProperty({ example: 3, description: 'Total tasks completed by this student' })
  totalTasksCompleted!: number;

  @ApiProperty({ example: 60, description: 'Percentage of assigned tasks completed by student (0-100)' })
  completionPercentage!: number;
}

export class ClassDetailResponseDto {
  @ApiProperty({ example: 1, description: 'Class ID' })
  id!: number;

  @ApiProperty({ example: 'Intro to Algorithms - Fall 2026', description: 'Class Name' })
  name!: string;

  @ApiPropertyOptional({ example: 'Beginner algorithm class using Catabloc', description: 'Class description' })
  description?: string | null;

  @ApiProperty({ type: TeacherSummaryDto, description: 'Teacher profile' })
  teacher!: TeacherSummaryDto;

  @ApiProperty({ example: 5, description: 'Total assigned tasks for this class' })
  totalTasksAssigned!: number;

  @ApiProperty({ example: 3, description: 'Total tasks completed by this student' })
  totalTasksCompleted!: number;

  @ApiProperty({ example: 60, description: 'Percentage of assigned tasks completed by student (0-100)' })
  completionPercentage!: number;

  @ApiProperty({ example: '2026-09-01T08:00:00.000Z', description: 'When the student enrolled in the class' })
  enrolledAt!: Date;
}
