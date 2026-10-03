import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsString,
  IsNotEmpty,
  IsOptional,
  IsNumber,
  IsEnum,
  IsBoolean,
  IsArray,
  Min,
  Max,
} from 'class-validator';
import { Difficulty } from '@prisma/client';
import type { MapLayout, StartConfig, GoalConfig } from '../engine/simulation.types.js';

export class CreateLevelDto {
  @ApiProperty({ example: 'The Maze Runner', description: 'Title of the level' })
  @IsString()
  @IsNotEmpty()
  title: string;

  @ApiPropertyOptional({ example: 'the-maze-runner', description: 'Optional unique slug' })
  @IsString()
  @IsOptional()
  slug?: string;

  @ApiPropertyOptional({ example: 'Guide the bot around walls to reach the star.', description: 'Brief description' })
  @IsString()
  @IsOptional()
  description?: string;

  @ApiPropertyOptional({ example: 1, description: 'Optional Chapter ID if associating with a campaign chapter' })
  @IsNumber()
  @IsOptional()
  chapterId?: number;

  @ApiPropertyOptional({ example: 1, description: 'Display order in chapter or level sequence' })
  @IsNumber()
  @IsOptional()
  order?: number;

  @ApiProperty({ enum: Difficulty, example: Difficulty.BEGINNER, description: 'Level difficulty' })
  @IsEnum(Difficulty)
  difficulty: Difficulty;

  @ApiProperty({ example: 5, description: 'Grid width (columns)', minimum: 3, maximum: 20 })
  @IsNumber()
  @Min(3)
  @Max(20)
  gridWidth: number;

  @ApiProperty({ example: 5, description: 'Grid height (rows)', minimum: 3, maximum: 20 })
  @IsNumber()
  @Min(3)
  @Max(20)
  gridHeight: number;

  @ApiProperty({
    example: { x: 0, y: 0, direction: 'EAST' },
    description: 'Starting position and orientation',
  })
  @IsNotEmpty()
  startConfig: StartConfig;

  @ApiProperty({
    example: { x: 4, y: 4 },
    description: 'Goal destination coordinate',
  })
  @IsNotEmpty()
  goalConfig: GoalConfig;

  @ApiProperty({
    example: {
      obstacles: [{ id: 'wall-1', type: 'WALL', x: 2, y: 2 }],
      collectibles: [{ id: 'key-1', type: 'KEY', x: 1, y: 1 }],
    },
    description: 'Polymorphic obstacle and collectible layout',
  })
  @IsNotEmpty()
  mapLayout: MapLayout;

  @ApiProperty({
    example: ['MOVE_FORWARD', 'TURN_LEFT', 'TURN_RIGHT'],
    description: 'List of block types permitted in this level',
  })
  @IsArray()
  @IsString({ each: true })
  allowedBlocks: string[];

  @ApiPropertyOptional({ example: 10, description: 'Maximum total blocks allowed' })
  @IsNumber()
  @IsOptional()
  maxBlocks?: number;

  @ApiPropertyOptional({ example: 5, description: 'Target block count for optimal 3-star solution' })
  @IsNumber()
  @IsOptional()
  targetBlocks?: number;

  @ApiPropertyOptional({ example: 50, description: 'Experience points awarded upon initial completion' })
  @IsNumber()
  @IsOptional()
  rewardXp?: number;

  @ApiPropertyOptional({ example: true, description: 'Whether the level is published for students to play' })
  @IsBoolean()
  @IsOptional()
  isPublished?: boolean;
}
