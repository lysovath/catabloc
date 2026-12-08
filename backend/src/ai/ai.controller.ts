import { Body, Controller, HttpCode, HttpStatus, Post } from '@nestjs/common';
import { ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { AiService } from './ai.service.js';
import { RequestHintDto } from './dto/request-hint.dto.js';

@ApiTags('AI Assistant')
@Controller('ai')
export class AiController {
  constructor(private readonly aiService: AiService) {}

  @Post('hint')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Request a Socratic hint from the AI Cat Tutor',
    description: 'Generates a guidance hint based on the level context, theory lesson, and student blocks.',
  })
  @ApiResponse({
    status: 200,
    description: 'The AI tutor hint response',
    schema: {
      type: 'object',
      properties: {
        hint: { type: 'string', example: 'Count how many steps the cat took versus how many tiles are left!' },
        provider: { type: 'string', example: 'gemini' },
        tier: { type: 'number', example: 1, description: 'Progressive hint tier level returned' },
      },
    },
  })
  async requestHint(@Body() dto: RequestHintDto) {
    return this.aiService.getHint(dto);
  }
}
