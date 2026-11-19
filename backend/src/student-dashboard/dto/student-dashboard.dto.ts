import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsEnum, IsOptional } from 'class-validator';
import { Difficulty, LevelStatus } from '@prisma/client';

export enum TaskStatusFilter {
  ALL = 'ALL',
  COMPLETED = 'COMPLETED',
  IN_PROGRESS = 'IN_PROGRESS',
  NOT_STARTED = 'NOT_STARTED',
  OVERDUE = 'OVERDUE',
}

export enum TaskStatus {
  COMPLETED = 'COMPLETED',
  IN_PROGRESS = 'IN_PROGRESS',
  NOT_STARTED = 'NOT_STARTED',
  OVERDUE = 'OVERDUE',
}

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

export class StudentDashboardResponseDto {
  @ApiProperty({ type: [ClassSummaryDto], description: 'List of classes the student is enrolled in' })
  enrolledClasses!: ClassSummaryDto[];

  @ApiProperty({ type: [UpcomingTaskDto], description: 'Upcoming incomplete tasks with future deadlines' })
  upcomingTasks!: UpcomingTaskDto[];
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

  @ApiProperty({ example: 100, description: 'Completion percentage' })
  completionPercentage!: number;

  @ApiProperty({ enum: TaskStatus, example: TaskStatus.COMPLETED, description: 'Task status' })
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
    description: 'Current student progress for this level (or default LOCKED if not started)',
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
