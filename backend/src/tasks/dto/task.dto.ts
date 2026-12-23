import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import {
  IsArray,
  IsBoolean,
  IsDateString,
  IsEnum,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  MaxLength,
  Min,
  ValidateNested,
} from 'class-validator';
import { Difficulty, LevelStatus } from '@prisma/client';
import { TaskStatus, TaskStatusFilter } from './task-status.enum.js';

export class GetClassTasksQueryDto {
  @ApiPropertyOptional({
    enum: TaskStatusFilter,
    default: TaskStatusFilter.ALL,
    description: 'Filter tasks by their completion/deadline status',
  })
  @IsOptional()
  @IsEnum(TaskStatusFilter)
  status?: TaskStatusFilter = TaskStatusFilter.ALL;
}

export class TaskSummaryItemDto {
  @ApiProperty({ example: 12, description: 'Task ID' })
  id!: number;

  @ApiProperty({ example: 'Week 2: Conditionals & Loops', description: 'Task title' })
  title!: string;

  @ApiPropertyOptional({ example: 'Complete the loops challenge set', description: 'Task description' })
  description?: string | null;

  @ApiProperty({ example: 1, description: 'Class ID' })
  classId!: number;

  @ApiPropertyOptional({ example: 2, description: 'Week number' })
  weekNumber?: number | null;

  @ApiPropertyOptional({ example: '2026-11-20T23:59:59.000Z', description: 'Task due date' })
  dueDate?: Date | null;

  @ApiProperty({ example: true, description: 'Whether task is assigned' })
  isAssigned!: boolean;

  @ApiPropertyOptional({ example: '2026-11-10T10:00:00.000Z', description: 'When task was assigned' })
  assignedAt?: Date | null;

  @ApiProperty({ example: 4, description: 'Total levels in task' })
  totalLevels!: number;

  @ApiProperty({ example: 4, description: 'Completed levels in task' })
  completedLevels!: number;

  @ApiProperty({ example: 100, description: 'Completion percentage (0-100)' })
  completionPercentage!: number;

  @ApiProperty({ enum: TaskStatus, example: TaskStatus.COMPLETED, description: 'Task status' })
  status!: TaskStatus;
}

export class UpcomingTaskDto {
  @ApiProperty({ example: 12, description: 'Task ID' })
  id!: number;

  @ApiProperty({ example: 'Week 2: Conditionals & Loops', description: 'Task title' })
  title!: string;

  @ApiPropertyOptional({ example: 'Complete the loops challenge set', description: 'Task description' })
  description?: string | null;

  @ApiProperty({ example: 1, description: 'Class ID this task belongs to' })
  classId!: number;

  @ApiProperty({ example: 'Intro to Algorithms - Fall 2026', description: 'Class name' })
  className!: string;

  @ApiPropertyOptional({ example: 2, description: 'Assigned week number' })
  weekNumber?: number | null;

  @ApiPropertyOptional({ example: '2026-11-20T23:59:59.000Z', description: 'Deadline for this task' })
  dueDate?: Date | null;

  @ApiProperty({ example: 4, description: 'Total levels grouped under this task' })
  totalLevels!: number;

  @ApiProperty({ example: 1, description: 'Number of levels student has completed' })
  completedLevels!: number;

  @ApiProperty({ example: 25, description: 'Percentage of levels completed (0-100)' })
  completionPercentage!: number;

  @ApiProperty({ enum: TaskStatus, example: TaskStatus.IN_PROGRESS, description: 'Student task status' })
  status!: TaskStatus;
}

export class TaskLevelStudentProgressDto {
  @ApiProperty({ enum: LevelStatus, example: LevelStatus.COMPLETED, description: 'Level completion status' })
  status!: LevelStatus;

  @ApiProperty({ example: 3, description: 'Stars earned (0-3)' })
  stars!: number;

  @ApiPropertyOptional({ example: 14, description: 'Best block count achieved' })
  bestBlockCount?: number | null;

  @ApiPropertyOptional({ example: '2026-11-12T15:30:00.000Z', description: 'Timestamp when level was completed' })
  completedAt?: Date | null;
}

export class TaskLevelDetailDto {
  @ApiProperty({ example: 1, description: 'Task Level mapping ID' })
  id!: number;

  @ApiProperty({ example: 42, description: 'Level ID' })
  levelId!: number;

  @ApiProperty({ example: 0, description: 'Level sequence order within the task' })
  order!: number;

  @ApiProperty({ example: 'Loop The Loop', description: 'Level title' })
  title!: string;

  @ApiProperty({ example: 'loop-the-loop', description: 'Level slug identifier' })
  slug!: string;

  @ApiProperty({ enum: Difficulty, example: Difficulty.BEGINNER, description: 'Level difficulty' })
  difficulty!: Difficulty;

  @ApiProperty({ example: 50, description: 'XP awarded on level completion' })
  rewardXp!: number;

  @ApiPropertyOptional({
    type: TaskLevelStudentProgressDto,
    description: 'Current student progress for this level (or null if not started)',
  })
  studentProgress?: TaskLevelStudentProgressDto | null;
}

export class TaskDetailResponseDto {
  @ApiProperty({ example: 12, description: 'Task ID' })
  id!: number;

  @ApiProperty({ example: 'Week 2: Conditionals & Loops', description: 'Task title' })
  title!: string;

  @ApiPropertyOptional({ example: 'Complete the loops challenge set', description: 'Task description' })
  description?: string | null;

  @ApiProperty({ example: 1, description: 'Class ID' })
  classId!: number;

  @ApiProperty({ example: 'Intro to Algorithms - Fall 2026', description: 'Class Name' })
  className!: string;

  @ApiPropertyOptional({ example: 2, description: 'Assigned week number' })
  weekNumber?: number | null;

  @ApiPropertyOptional({ example: '2026-11-20T23:59:59.000Z', description: 'Task deadline' })
  dueDate?: Date | null;

  @ApiProperty({ example: true, description: 'Whether task is assigned' })
  isAssigned!: boolean;

  @ApiPropertyOptional({ example: '2026-11-10T10:00:00.000Z', description: 'When task was assigned' })
  assignedAt?: Date | null;

  @ApiProperty({ example: 4, description: 'Total levels in task' })
  totalLevels!: number;

  @ApiProperty({ example: 2, description: 'Levels completed by student' })
  completedLevels!: number;

  @ApiProperty({ example: 50, description: 'Task completion percentage' })
  completionPercentage!: number;

  @ApiProperty({ enum: TaskStatus, example: TaskStatus.IN_PROGRESS, description: 'Task status' })
  status!: TaskStatus;

  @ApiProperty({ type: [TaskLevelDetailDto], description: 'List of assigned levels in this task' })
  levels!: TaskLevelDetailDto[];
}

export class TaskLevelInputDto {
  @ApiProperty({
    example: 42,
    description: 'Level ID to attach to the task',
    minimum: 1,
  })
  @IsInt({ message: 'levelId must be an integer' })
  @Min(1, { message: 'levelId must be at least 1' })
  levelId!: number;

  @ApiPropertyOptional({
    example: 0,
    description:
      'Display sequence order within the task (defaults to array index if omitted)',
    minimum: 0,
  })
  @IsOptional()
  @IsInt({ message: 'order must be an integer' })
  @Min(0, { message: 'order must be at least 0' })
  order?: number;
}

export class CreateTaskDto {
  @ApiProperty({
    example: 'Week 2: Conditionals & Loops',
    description: 'Task title',
    maxLength: 150,
  })
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim() : value,
  )
  @IsString({ message: 'title must be a string' })
  @IsNotEmpty({ message: 'title should not be empty' })
  @MaxLength(150, { message: 'title cannot exceed 150 characters' })
  title!: string;

  @ApiPropertyOptional({
    example: 'Complete the loops challenge set before Friday',
    nullable: true,
    description: 'Optional task description',
    maxLength: 1000,
  })
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim() : value,
  )
  @IsOptional()
  @IsString({ message: 'description must be a string' })
  @MaxLength(1000, { message: 'description cannot exceed 1000 characters' })
  description?: string | null;

  @ApiPropertyOptional({
    example: 2,
    nullable: true,
    description: 'Optional week number',
    minimum: 1,
  })
  @IsOptional()
  @IsInt({ message: 'weekNumber must be an integer' })
  @Min(1, { message: 'weekNumber must be at least 1' })
  weekNumber?: number | null;

  @ApiPropertyOptional({
    example: '2027-01-15T23:59:59.000Z',
    nullable: true,
    description:
      'Optional ISO-8601 due date timestamp (must be in the future when provided)',
  })
  @IsOptional()
  @IsDateString(
    {},
    { message: 'dueDate must be a valid ISO-8601 date string' },
  )
  dueDate?: string | null;

  @ApiPropertyOptional({
    example: true,
    default: true,
    description:
      'Whether to assign the task immediately. Defaults to true (setting assignedAt to now); pass false to save as a draft.',
  })
  @IsOptional()
  @IsBoolean({ message: 'isAssigned must be a boolean' })
  isAssigned?: boolean;

  @ApiPropertyOptional({
    type: [TaskLevelInputDto],
    description:
      'Optional ordered list of levels to attach to this task. Teachers can attach published official levels or their own levels; admins can attach any level.',
  })
  @IsOptional()
  @IsArray({ message: 'levels must be an array' })
  @ValidateNested({ each: true })
  @Type(() => TaskLevelInputDto)
  levels?: TaskLevelInputDto[];
}

export class UpdateTaskDto {
  @ApiPropertyOptional({
    example: 'Week 2: Loops Mastery',
    description: 'Updated task title',
    maxLength: 150,
  })
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim() : value,
  )
  @IsOptional()
  @IsString({ message: 'title must be a string' })
  @IsNotEmpty({ message: 'title should not be empty' })
  @MaxLength(150, { message: 'title cannot exceed 150 characters' })
  title?: string;

  @ApiPropertyOptional({
    example: 'Updated instructions for this week',
    nullable: true,
    description: 'Updated task description (pass null to clear)',
    maxLength: 1000,
  })
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim() : value,
  )
  @IsOptional()
  @IsString({ message: 'description must be a string' })
  @MaxLength(1000, { message: 'description cannot exceed 1000 characters' })
  description?: string | null;

  @ApiPropertyOptional({
    example: 3,
    nullable: true,
    description: 'Updated week number (pass null to clear)',
    minimum: 1,
  })
  @IsOptional()
  @IsInt({ message: 'weekNumber must be an integer' })
  @Min(1, { message: 'weekNumber must be at least 1' })
  weekNumber?: number | null;

  @ApiPropertyOptional({
    example: '2027-01-20T23:59:59.000Z',
    nullable: true,
    description:
      'Updated ISO-8601 due date timestamp (must be in the future if changed; pass null to clear)',
  })
  @IsOptional()
  @IsDateString(
    {},
    { message: 'dueDate must be a valid ISO-8601 date string' },
  )
  dueDate?: string | null;

  @ApiPropertyOptional({
    example: true,
    description:
      'Updated assignment flag. Toggling false -> true sets assignedAt to now; true -> false clears assignedAt to null.',
  })
  @IsOptional()
  @IsBoolean({ message: 'isAssigned must be a boolean' })
  isAssigned?: boolean;

  @ApiPropertyOptional({
    type: [TaskLevelInputDto],
    description:
      'Replaces all attached levels atomically when provided (including empty array []). Omit to keep existing levels.',
  })
  @IsOptional()
  @IsArray({ message: 'levels must be an array' })
  @ValidateNested({ each: true })
  @Type(() => TaskLevelInputDto)
  levels?: TaskLevelInputDto[];
}

export class TeacherTaskLevelDto {
  @ApiProperty({ example: 1, description: 'Task level mapping ID' })
  id!: number;

  @ApiProperty({ example: 42, description: 'Level ID' })
  levelId!: number;

  @ApiProperty({ example: 0, description: 'Level sequence order within the task' })
  order!: number;

  @ApiProperty({ example: 'Loop The Loop', description: 'Level title' })
  title!: string;

  @ApiProperty({ example: 'loop-the-loop', description: 'Level slug identifier' })
  slug!: string;

  @ApiProperty({ enum: Difficulty, example: Difficulty.BEGINNER, description: 'Level difficulty' })
  difficulty!: Difficulty;

  @ApiProperty({ example: 50, description: 'XP awarded on level completion' })
  rewardXp!: number;

  @ApiProperty({ example: true, description: 'Whether the level is an official campaign level' })
  isOfficial!: boolean;

  @ApiProperty({ example: true, description: 'Whether the level is published' })
  isPublished!: boolean;
}

export class TeacherTaskResponseDto {
  @ApiProperty({ example: 12, description: 'Task ID' })
  id!: number;

  @ApiProperty({ example: 'Week 2: Conditionals & Loops', description: 'Task title' })
  title!: string;

  @ApiPropertyOptional({
    example: 'Complete the loops challenge set before Friday',
    nullable: true,
    description: 'Task description',
  })
  description!: string | null;

  @ApiProperty({ example: 1, description: 'Class ID' })
  classId!: number;

  @ApiProperty({ example: 'Intro to Algorithms - Fall 2026', description: 'Class name' })
  className!: string;

  @ApiPropertyOptional({ example: 2, nullable: true, description: 'Week number' })
  weekNumber!: number | null;

  @ApiPropertyOptional({
    example: '2027-01-15T23:59:59.000Z',
    nullable: true,
    description: 'Task due date',
  })
  dueDate!: Date | null;

  @ApiProperty({ example: true, description: 'Whether the task is assigned to students' })
  isAssigned!: boolean;

  @ApiPropertyOptional({
    example: '2026-12-21T03:00:00.000Z',
    nullable: true,
    description: 'Timestamp when the task was assigned',
  })
  assignedAt!: Date | null;

  @ApiProperty({ example: 2, description: 'Total number of levels attached to this task' })
  totalLevels!: number;

  @ApiProperty({ type: [TeacherTaskLevelDto], description: 'Ordered list of attached levels' })
  levels!: TeacherTaskLevelDto[];

  @ApiProperty({ example: '2026-12-21T03:00:00.000Z', description: 'Creation timestamp' })
  createdAt!: Date;

  @ApiProperty({ example: '2026-12-21T03:00:00.000Z', description: 'Last update timestamp' })
  updatedAt!: Date;
}

export class DeleteTaskResponseDto {
  @ApiProperty({ example: true, description: 'Deletion confirmation flag' })
  deleted!: boolean;

  @ApiProperty({ example: 12, description: 'Deleted task ID' })
  id!: number;
}
