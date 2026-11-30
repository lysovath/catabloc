import { Body, Controller, HttpCode, HttpStatus, Post } from '@nestjs/common';
import { ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { AiService } from './ai.service.js';
import { RequestHintDto } from './dto/request-hint.dto.js';
import { RequestChatDto } from './dto/request-chat.dto.js';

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

  @Post('chat')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Conversational chat with the Socratic AI Cat Tutor',
    description: 'Handles interactive multi-turn Q&A about level concepts, debugging logic, and coding guidance.',
  })
  @ApiResponse({
    status: 200,
    description: 'The AI cat tutor conversational response',
    schema: {
      type: 'object',
      properties: {
        reply: {
          type: 'string',
          example: 'Meow! 🐾 Your Repeat loop executes 4 times, but the water hazard is only 2 tiles ahead. How many steps should the loop run instead?',
        },
        provider: { type: 'string', example: 'gemini' },
      },
    },
  })
  async chat(@Body() dto: RequestChatDto) {
    return this.aiService.chat(dto);
  }
}
