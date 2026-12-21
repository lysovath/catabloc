import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Difficulty, Direction, LevelStatus } from '@prisma/client';

/**
 * Standard HTTP Error Response
 */
export class ErrorResponseDto {
  @ApiProperty({ example: 404, description: 'HTTP status code' })
  statusCode!: number;

  @ApiProperty({
    example: 'Level with ID 42 not found',
    description: 'Human-readable error description or reason',
  })
  message!: string;

  @ApiPropertyOptional({
    example: 'Not Found',
    description: 'HTTP error title / type',
  })
  error?: string;
}

/**
 * Validation Error Response (HTTP 400 from ValidationPipe)
 */
export class ValidationErrorResponseDto {
  @ApiProperty({ example: 400, description: 'HTTP status code' })
  statusCode!: number;

  @ApiProperty({
    example: ['title should not be empty', 'difficulty must be a valid enum value'],
    description: 'List of validation errors',
    type: [String],
  })
  message!: string[];

  @ApiProperty({ example: 'Bad Request', description: 'HTTP error title' })
  error!: string;
}

/**
 * User Progress details for a level
 */
export class LevelProgressDto {
  @ApiProperty({ enum: LevelStatus, example: LevelStatus.UNLOCKED, description: 'Level access status' })
  status!: LevelStatus;

  @ApiProperty({ example: 3, description: 'Number of stars earned (0-3)' })
  stars!: number;

  @ApiPropertyOptional({ example: 4, nullable: true, description: 'Lowest block count used to solve' })
  bestBlockCount!: number | null;

  @ApiPropertyOptional({
    example: [{ type: 'MOVE_FORWARD' }, { type: 'TURN_RIGHT' }],
    nullable: true,
    description: 'Last saved workspace block sequence AST',
  })
  savedCode!: any | null;
}

/**
 * Chapter level summary in campaign map
 */
export class ChapterLevelItemDto {
  @ApiProperty({ example: 1 })
  id!: number;

  @ApiProperty({ example: 'First Steps' })
  title!: string;

  @ApiPropertyOptional({ example: 'Program the robot to move straight ahead to the finish flag.', nullable: true })
  description!: string | null;

  @ApiPropertyOptional({ example: 1, nullable: true })
  order!: number | null;

  @ApiProperty({ enum: Difficulty, example: Difficulty.BEGINNER })
  difficulty!: Difficulty;

  @ApiProperty({ example: 50 })
  rewardXp!: number;

  @ApiPropertyOptional({ example: 3, nullable: true })
  targetBlocks!: number | null;

  @ApiPropertyOptional({ example: 5, nullable: true })
  maxBlocks!: number | null;

  @ApiProperty({ example: 5 })
  gridWidth!: number;

  @ApiProperty({ example: 5 })
  gridHeight!: number;

  @ApiProperty({ type: () => LevelProgressDto })
  progress!: LevelProgressDto;
}

/**
 * Chapter response in campaign map
 */
export class ChapterResponseDto {
  @ApiProperty({ example: 1 })
  id!: number;

  @ApiProperty({ example: 'Forest of Logic' })
  title!: string;

  @ApiProperty({ example: 'forest-of-logic' })
  slug!: string;

  @ApiPropertyOptional({ example: 'Learn sequence, rotation, obstacle jumping, and puzzle keys.', nullable: true })
  description!: string | null;

  @ApiProperty({ example: 1 })
  order!: number;

  @ApiProperty({ example: true })
  isPublished!: boolean;

  @ApiProperty({ example: '2026-09-29T17:05:08.000Z' })
  createdAt!: Date;

  @ApiProperty({ example: '2026-09-29T17:05:08.000Z' })
  updatedAt!: Date;

  @ApiProperty({ type: () => [ChapterLevelItemDto] })
  levels!: ChapterLevelItemDto[];
}

/**
 * Minimal Creator Profile
 */
export class LevelCreatorDto {
  @ApiProperty({ example: 10 })
  id!: number;

  @ApiProperty({ example: 'teacher_jane' })
  username!: string;
}

/**
 * Minimal Chapter Reference
 */
export class LevelChapterDto {
  @ApiProperty({ example: 1 })
  id!: number;

  @ApiProperty({ example: 'Forest of Logic' })
  title!: string;

  @ApiProperty({ example: 'forest-of-logic' })
  slug!: string;

  @ApiProperty({ example: 1 })
  order!: number;
}

/**
 * Complete Level Details
 */
export class LevelDetailResponseDto {
  @ApiProperty({ example: 1 })
  id!: number;

  @ApiProperty({ example: 'First Steps' })
  title!: string;

  @ApiProperty({ example: 'first-steps' })
  slug!: string;

  @ApiPropertyOptional({ example: 'Program the robot to move straight ahead to the finish flag.', nullable: true })
  description!: string | null;

  @ApiProperty({ enum: Difficulty, example: Difficulty.BEGINNER })
  difficulty!: Difficulty;

  @ApiProperty({ example: true })
  isOfficial!: boolean;

  @ApiPropertyOptional({ example: 1, nullable: true })
  chapterId!: number | null;

  @ApiPropertyOptional({ type: () => LevelChapterDto, nullable: true })
  chapter!: LevelChapterDto | null;

  @ApiPropertyOptional({ example: 1, nullable: true })
  order!: number | null;

  @ApiPropertyOptional({ example: null, nullable: true })
  creatorId!: number | null;

  @ApiPropertyOptional({ type: () => LevelCreatorDto, nullable: true })
  creator!: LevelCreatorDto | null;

  @ApiProperty({ example: 5 })
  gridWidth!: number;

  @ApiProperty({ example: 5 })
  gridHeight!: number;

  @ApiProperty({
    example: { x: 0, y: 2, direction: Direction.EAST },
    description: 'Starting position and orientation',
  })
  startConfig!: any;

  @ApiProperty({
    example: { x: 3, y: 2 },
    description: 'Goal coordinate',
  })
  goalConfig!: any;

  @ApiProperty({
    example: { obstacles: [], collectibles: [] },
    description: 'Obstacles and collectibles map grid layout',
  })
  mapLayout!: any;

  @ApiProperty({
    example: ['MOVE_FORWARD', 'TURN_LEFT', 'TURN_RIGHT'],
    type: [String],
  })
  allowedBlocks!: string[];

  @ApiPropertyOptional({ example: 5, nullable: true })
  maxBlocks!: number | null;

  @ApiPropertyOptional({ example: 3, nullable: true })
  targetBlocks!: number | null;

  @ApiProperty({ example: 50 })
  rewardXp!: number;

  @ApiProperty({ example: true })
  isPublished!: boolean;

  @ApiPropertyOptional({
    example: 2,
    nullable: true,
    description: 'ID of the next campaign level in sequence, or null if final level/custom level',
  })
  nextLevelId!: number | null;

  @ApiPropertyOptional({
    type: () => LevelProgressDto,
    nullable: true,
    description: 'User progress if authenticated, or null for guests',
  })
  progress!: LevelProgressDto | null;

  @ApiProperty({ example: '2026-09-29T17:05:08.000Z' })
  createdAt!: Date;

  @ApiProperty({ example: '2026-09-29T17:05:08.000Z' })
  updatedAt!: Date;
}

/**
 * Community Level Item
 */
export class CommunityLevelItemDto extends LevelDetailResponseDto {
  @ApiProperty({
    example: { submissions: 12 },
    description: 'Aggregate counts',
  })
  _count!: {
    submissions: number;
  };
}

/**
 * Pagination Metadata
 */
export class PaginationMetaDto {
  @ApiProperty({ example: 45 })
  total!: number;

  @ApiProperty({ example: 1 })
  page!: number;

  @ApiProperty({ example: 20 })
  limit!: number;

  @ApiProperty({ example: 3 })
  totalPages!: number;
}

/**
 * Paginated Community Levels
 */
export class CommunityLevelsResponseDto {
  @ApiProperty({ type: () => [CommunityLevelItemDto] })
  data!: CommunityLevelItemDto[];

  @ApiProperty({ type: () => PaginationMetaDto })
  pagination!: PaginationMetaDto;
}

/**
 * Teacher Level List Item with counts
 */
export class TeacherLevelListItemDto extends LevelDetailResponseDto {
  @ApiProperty({
    example: { submissions: 24, progress: 15 },
    description: 'Aggregate student engagement metrics',
  })
  _count!: {
    submissions: number;
    progress: number;
  };
}

/**
 * Delete Level Response
 */
export class DeleteLevelResponseDto {
  @ApiProperty({ example: 'Level deleted successfully' })
  message!: string;

  @ApiProperty({ example: 15 })
  id!: number;
}

/**
 * Simulation Position
 */
export class SimulationPositionDto {
  @ApiProperty({ example: 3 })
  x!: number;

  @ApiProperty({ example: 2 })
  y!: number;

  @ApiProperty({ enum: Direction, example: Direction.EAST })
  direction!: Direction;
}

/**
 * Simulation Trace Step
 */
export class SimulationTraceDto {
  @ApiProperty({ example: 1 })
  step!: number;

  @ApiPropertyOptional({ example: 'blk_123_move' })
  blockId?: string;

  @ApiProperty({ example: 1 })
  x!: number;

  @ApiProperty({ example: 2 })
  y!: number;

  @ApiProperty({ enum: Direction, example: Direction.EAST })
  direction!: Direction;

  @ApiProperty({ example: 'MOVE_FORWARD' })
  action!: string;

  @ApiProperty({ example: 'SUCCESS' })
  status!: string;

  @ApiPropertyOptional({ example: null, nullable: true })
  carriedItem?: string | null;
}

/**
 * Submission Execution Result
 */
export class SubmitLevelResponseDto {
  @ApiPropertyOptional({
    example: true,
    description: 'Returned if submitted with saveOnly: true',
  })
  saved?: boolean;

  @ApiPropertyOptional({ example: true, description: 'Whether the goal was reached successfully' })
  isSuccess?: boolean;

  @ApiPropertyOptional({ example: 3, description: 'Stars awarded for this solution (1-3)' })
  stars?: number;

  @ApiPropertyOptional({ example: 50, description: 'XP points granted on first-time completion' })
  xpAwarded?: number;

  @ApiPropertyOptional({ example: 4, description: 'Total execution steps taken to reach goal' })
  stepsTaken?: number;

  @ApiPropertyOptional({ type: () => SimulationPositionDto })
  finalPosition?: SimulationPositionDto;

  @ApiPropertyOptional({
    type: () => [SimulationTraceDto],
    description: 'Chronological execution trace frames for game animation playback',
  })
  traces?: SimulationTraceDto[];

  @ApiPropertyOptional({ example: ['key-1'], type: [String], description: 'IDs of collected items' })
  collectedItems?: string[];

  @ApiPropertyOptional({
    example: 2,
    nullable: true,
    description: 'Next unlocked campaign level ID, or null if none',
  })
  nextLevelId?: number | null;

  @ApiPropertyOptional({
    example: 'Execution finished without reaching goal',
    description: 'Failure reason description if isSuccess is false',
  })
  errorReason?: string;
}
