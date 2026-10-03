import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsArray, IsBoolean, IsNotEmpty, IsNumber, IsOptional } from 'class-validator';
import type { BlockInstruction } from '../engine/simulation.types.js';

export class SubmitLevelDto {
  @ApiProperty({
    example: [
      { type: 'MOVE_FORWARD' },
      { type: 'TURN_LEFT' },
      { type: 'MOVE_FORWARD' },
    ],
    description: 'Array of block instructions constructed by the user',
  })
  @IsArray()
  @IsNotEmpty()
  code: BlockInstruction[];

  @ApiProperty({ example: 3, description: 'Total number of blocks placed in workspace' })
  @IsNumber()
  blockCount: number;

  @ApiPropertyOptional({
    example: false,
    description: 'If true, only autosaves the workspace code without running grading simulation',
  })
  @IsBoolean()
  @IsOptional()
  saveOnly?: boolean;
}
