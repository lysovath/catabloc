import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Body,
  Param,
  Query,
  UseGuards,
  ParseIntPipe,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiQuery,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { Role } from '@prisma/client';
import { LevelsService } from './levels.service.js';
import { CreateLevelDto, UpdateLevelDto, SubmitLevelDto } from './dto/index.js';
import {
  JwtAuthGuard,
  OptionalJwtAuthGuard,
  RolesGuard,
  Roles,
  CurrentUser,
} from '../auth/index.js';
import type { SanitizedUser } from '../users/index.js';

@ApiTags('Game Levels')
@Controller('levels')
export class LevelsController {
  constructor(private readonly levelsService: LevelsService) {}

  @Get('chapters')
  @UseGuards(OptionalJwtAuthGuard)
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({
    summary: 'Get all campaign chapters and levels',
    description:
      'Fetches the sequence of campaign chapters and levels. If authenticated, includes the user progress (status, stars, saved code).',
  })
  @ApiResponse({ status: 200, description: 'Campaign chapters and levels list.' })
  async getChapters(@CurrentUser() user?: SanitizedUser) {
    return this.levelsService.getChapters(user?.id);
  }

  @Get('community')
  @ApiOperation({
    summary: 'Browse published custom levels created by teachers and community',
    description: 'Returns a paginated list of non-campaign custom levels.',
  })
  @ApiQuery({ name: 'page', required: false, type: Number, example: 1 })
  @ApiQuery({ name: 'limit', required: false, type: Number, example: 20 })
  @ApiResponse({ status: 200, description: 'Paginated list of community levels.' })
  async getCommunityLevels(
    @Query('page') page = '1',
    @Query('limit') limit = '20',
  ) {
    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const limitNum = Math.min(50, Math.max(1, parseInt(limit, 10) || 20));
    return this.levelsService.getCommunityLevels(pageNum, limitNum);
  }

  @Get('teacher/my-levels')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.TEACHER, Role.ADMIN)
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({
    summary: 'Get custom levels created by the logged-in teacher',
    description: 'Requires TEACHER or ADMIN role.',
  })
  @ApiResponse({ status: 200, description: 'List of teacher levels.' })
  @ApiResponse({ status: 403, description: 'Forbidden. Role must be TEACHER or ADMIN.' })
  async getTeacherLevels(@CurrentUser() user: SanitizedUser) {
    return this.levelsService.getTeacherLevels(user.id);
  }

  @Post('teacher')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.TEACHER, Role.ADMIN)
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({
    summary: 'Create a new custom level (Teacher Level Creator)',
    description:
      'Creates a custom level with configurable grid dimensions, obstacles, collectibles, and block rules.',
  })
  @ApiResponse({ status: 201, description: 'Level created successfully.' })
  @ApiResponse({ status: 403, description: 'Forbidden. Role must be TEACHER or ADMIN.' })
  async createTeacherLevel(
    @CurrentUser() user: SanitizedUser,
    @Body() dto: CreateLevelDto,
  ) {
    return this.levelsService.createTeacherLevel(user.id, dto);
  }

  @Patch('teacher/:id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.TEACHER, Role.ADMIN)
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({
    summary: 'Update an existing custom level',
    description: 'Teacher can update levels they created. Admin can update any level.',
  })
  @ApiResponse({ status: 200, description: 'Level updated successfully.' })
  @ApiResponse({ status: 403, description: 'Forbidden. Cannot edit another teacher level.' })
  @ApiResponse({ status: 404, description: 'Level not found.' })
  async updateTeacherLevel(
    @CurrentUser() user: SanitizedUser,
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateLevelDto,
  ) {
    return this.levelsService.updateTeacherLevel(user.id, id, dto, user.role);
  }

  @Delete('teacher/:id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.TEACHER, Role.ADMIN)
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({
    summary: 'Delete a custom level',
    description: 'Teacher can delete their own levels. Admin can delete any level.',
  })
  @ApiResponse({ status: 200, description: 'Level deleted successfully.' })
  @ApiResponse({ status: 403, description: 'Forbidden. Cannot delete another teacher level.' })
  @ApiResponse({ status: 404, description: 'Level not found.' })
  async deleteTeacherLevel(
    @CurrentUser() user: SanitizedUser,
    @Param('id', ParseIntPipe) id: number,
  ) {
    return this.levelsService.deleteTeacherLevel(user.id, id, user.role);
  }

  @Get(':id')
  @UseGuards(OptionalJwtAuthGuard)
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({
    summary: 'Get details of a specific level',
    description:
      'Returns grid layout, obstacles, allowed blocks, start/goal configs, nextLevelId, and user saved progress if authenticated.',
  })
  @ApiResponse({ status: 200, description: 'Level details.' })
  @ApiResponse({ status: 404, description: 'Level not found.' })
  async getLevelById(
    @Param('id', ParseIntPipe) id: number,
    @CurrentUser() user?: SanitizedUser,
  ) {
    return this.levelsService.getLevelById(id, user?.id);
  }

  @Post(':id/submit')
  @UseGuards(JwtAuthGuard)
  @HttpCode(HttpStatus.OK)
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({
    summary: 'Submit or autosave student solution for a level',
    description:
      'Simulates the block instructions deterministically against the level map. Awards stars, records submission, unlocks the next level, and grants XP on first completion.',
  })
  @ApiResponse({
    status: 200,
    description:
      'Simulation result containing isSuccess, stars, traces for step animation, and XP awarded.',
  })
  @ApiResponse({ status: 401, description: 'Unauthorized. Login required to submit solutions.' })
  @ApiResponse({ status: 404, description: 'Level not found.' })
  async submitSolution(
    @CurrentUser() user: SanitizedUser,
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: SubmitLevelDto,
  ) {
    return this.levelsService.submitSolution(user.id, id, dto);
  }
}
