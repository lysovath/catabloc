import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseIntPipe,
  Post,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { AiService } from './ai.service.js';
import { RequestHintDto } from './dto/request-hint.dto.js';
import { RequestChatDto } from './dto/request-chat.dto.js';
import { CurrentUser, JwtAuthGuard, OptionalJwtAuthGuard } from '../auth/index.js';
import type { SanitizedUser } from '../users/index.js';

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
  @UseGuards(OptionalJwtAuthGuard)
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({
    summary: 'Conversational chat with the Socratic AI Cat Tutor',
    description:
      'Handles interactive multi-turn Q&A about level concepts, debugging logic, and coding guidance. If authenticated and levelId is provided, saves the exchange and retains up to 5 recent messages.',
  })
  @ApiResponse({
    status: 200,
    description: 'The AI cat tutor conversational response',
    schema: {
      type: 'object',
      properties: {
        reply: {
          type: 'string',
          example: 'Your repeat loop runs 4 times, but the water tile is 2 steps ahead. How many times should it repeat instead?',
        },
        provider: { type: 'string', example: 'gemini' },
        history: {
          type: 'array',
          description: 'Up to 5 most recent saved chat messages for this student & level (when authenticated with levelId)',
          items: {
            type: 'object',
            properties: {
              id: { type: 'number', example: 12 },
              role: { type: 'string', enum: ['user', 'assistant'], example: 'assistant' },
              content: { type: 'string' },
              createdAt: { type: 'string', format: 'date-time' },
            },
          },
        },
      },
    },
  })
  async chat(@Body() dto: RequestChatDto, @CurrentUser() user?: SanitizedUser) {
    return this.aiService.chat(dto, user?.id);
  }

  @Get('chat/suggestions')
  @ApiOperation({
    summary: 'Get quick-start suggested messages for the AI chatbot',
    description: 'Returns up to 3 ready-to-click starter prompts so students can start chatting without typing.',
  })
  @ApiResponse({
    status: 200,
    description: 'List of 3 suggested starter prompts',
    schema: {
      type: 'object',
      properties: {
        suggestions: {
          type: 'array',
          maxItems: 3,
          items: { type: 'string' },
          example: [
            'What can you help me with?',
            'How do the blocks and game flow work?',
            'Check my current blocks',
          ],
        },
      },
    },
  })
  getChatSuggestions() {
    return { suggestions: this.aiService.getChatSuggestions() };
  }

  @Get('chat/history/:levelId')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({
    summary: 'Get stored AI chat history for a level',
    description: 'Returns up to the 5 most recent saved messages between the logged-in student and AI Tutor for the given level, along with up to 3 suggested starter messages.',
  })
  @ApiResponse({
    status: 200,
    description: 'Recent chat messages ordered from oldest to newest (max 5) plus suggested prompts (max 3)',
    schema: {
      type: 'object',
      properties: {
        levelId: { type: 'number', example: 1 },
        messages: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              id: { type: 'number', example: 1 },
              role: { type: 'string', enum: ['user', 'assistant'], example: 'user' },
              content: { type: 'string', example: 'Why did my cat hit the water?' },
              createdAt: { type: 'string', format: 'date-time' },
            },
          },
        },
        suggestions: {
          type: 'array',
          maxItems: 3,
          items: { type: 'string' },
          example: [
            'What can you help me with?',
            'How do the blocks and game flow work?',
            'Check my current blocks',
          ],
        },
      },
    },
  })
  async getChatHistory(
    @Param('levelId', ParseIntPipe) levelId: number,
    @CurrentUser() user: SanitizedUser,
  ) {
    const messages = await this.aiService.getChatHistory(user.id, levelId);
    return {
      levelId,
      messages,
      suggestions: this.aiService.getChatSuggestions(),
    };
  }

  @Delete('chat/history/:levelId')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({
    summary: 'Clear stored AI chat history for a level',
    description: 'Deletes saved chat messages between the logged-in student and AI Cat Tutor for the specified level.',
  })
  @ApiResponse({
    status: 200,
    description: 'Number of deleted chat messages',
    schema: {
      type: 'object',
      properties: {
        levelId: { type: 'number', example: 1 },
        deletedCount: { type: 'number', example: 5 },
      },
    },
  })
  async clearChatHistory(
    @Param('levelId', ParseIntPipe) levelId: number,
    @CurrentUser() user: SanitizedUser,
  ) {
    const { deletedCount } = await this.aiService.clearChatHistory(user.id, levelId);
    return { levelId, deletedCount };
  }
}
