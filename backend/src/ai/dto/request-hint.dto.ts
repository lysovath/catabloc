import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsNotEmpty, IsOptional, IsString, IsArray, IsObject, IsInt, Min, Max, ValidateNested } from 'class-validator';
import { Type } from 'class-transformer';

export class PositionDto {
  @ApiProperty({ example: 0 })
  x!: number;

  @ApiProperty({ example: 0 })
  y!: number;

  @ApiPropertyOptional({ example: 'EAST' })
  direction?: string;
}

export class ObstacleTileDto {
  @ApiProperty({ description: 'Tile type', example: 'WATER' })
  type!: string;

  @ApiProperty({ example: 2 })
  x!: number;

  @ApiProperty({ example: 3 })
  y!: number;
}

export class RequestHintDto {
  @ApiProperty({
    description: 'Title of the level',
    example: 'Level 1: The Loop Highway',
  })
  @IsString()
  @IsNotEmpty()
  levelTitle!: string;

  @ApiPropertyOptional({
    description: 'Mission description / goal text',
    example: 'Guide the cat to reach the fish tile',
  })
  @IsString()
  @IsOptional()
  goalDescription?: string;

  @ApiPropertyOptional({
    description: 'The short theory or lesson concept taught in this level',
    example: 'Loops allow code to repeat actions without duplicating blocks.',
  })
  @IsString()
  @IsOptional()
  theoryText?: string;

  @ApiPropertyOptional({
    description: 'Cat starting position and orientation',
    example: { x: 0, y: 0, direction: 'EAST' },
  })
  @IsObject()
  @IsOptional()
  startConfig?: { x: number; y: number; direction?: string };

  @ApiPropertyOptional({
    description: 'Target goal coordinates',
    example: { x: 4, y: 2 },
  })
  @IsObject()
  @IsOptional()
  goalConfig?: { x: number; y: number };

  @ApiPropertyOptional({
    description: 'Current blocks in the student workspace',
    example: ['MOVE_FORWARD', 'REPEAT(2, [MOVE_FORWARD])'],
  })
  @IsArray()
  @IsOptional()
  currentBlocks?: any[];

  @ApiPropertyOptional({
    description: 'Last simulation failure reason if user already ran the code',
    example: 'Walked into WATER at (2, 3)',
  })
  @IsString()
  @IsOptional()
  lastError?: string;

  @ApiPropertyOptional({
    description: 'List of hazard/obstacle tiles on the map (walls, water, spikes, ice, etc.)',
    example: [
      { type: 'WATER', x: 2, y: 3 },
      { type: 'SPIKE', x: 3, y: 1 },
    ],
    type: [ObstacleTileDto],
  })
  @IsArray()
  @IsOptional()
  obstacles?: ObstacleTileDto[];

  @ApiPropertyOptional({
    description: 'Progressive hint tier level (1 = Nudge, 2 = Conceptual Clue, 3 = Direct Logic Audit)',
    example: 1,
    minimum: 1,
    maximum: 3,
    default: 1,
  })
  @IsInt()
  @Min(1)
  @Max(3)
  @IsOptional()
  hintTier?: number;
}
