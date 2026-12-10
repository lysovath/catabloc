import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsArray,
  IsIn,
  IsInt,
  IsNotEmpty,
  IsObject,
  IsOptional,
  IsString,
  Min,
  ValidateNested,
} from 'class-validator';
import { Type } from 'class-transformer';
import { ObstacleTileDto, PositionDto } from './request-hint.dto.js';

export class ChatMessageDto {
  @ApiProperty({
    description: 'Role of the message author',
    enum: ['user', 'assistant'],
    example: 'user',
  })
  @IsIn(['user', 'assistant'])
  @IsNotEmpty()
  role!: 'user' | 'assistant';

  @ApiProperty({
    description: 'Content of the message',
    example: 'Why did my cat run into the water?',
  })
  @IsString()
  @IsNotEmpty()
  content!: string;
}

export class RequestChatDto {
  @ApiProperty({
    description: 'Conversation history of messages between student and AI',
    type: [ChatMessageDto],
    example: [
      { role: 'user', content: 'What does a Repeat block do?' },
      {
        role: 'assistant',
        content: 'Meow! 🐾 A Repeat block loops the actions inside it multiple times without needing duplicate blocks!',
      },
      { role: 'user', content: 'Why did my cat hit the water at tile (2,3)?' },
    ],
  })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => ChatMessageDto)
  messages!: ChatMessageDto[];

  @ApiPropertyOptional({
    description: 'Database ID of the level (used to store and restore up to 5 recent chat messages for logged-in students)',
    example: 1,
    minimum: 1,
  })
  @IsInt()
  @Min(1)
  @IsOptional()
  levelId?: number;

  @ApiProperty({
    description: 'Title of the current level',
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
  startConfig?: PositionDto;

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
}
