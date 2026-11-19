import {
  Controller,
  Get,
  Param,
  UseGuards,
  ParseIntPipe,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { Role } from '@prisma/client';
import {
  JwtAuthGuard,
  RolesGuard,
  Roles,
  CurrentUser,
} from '../auth/index.js';
import type { SanitizedUser } from '../users/index.js';
import { TasksService } from './tasks.service.js';
import { TaskDetailResponseDto } from './dto/index.js';
import { ErrorResponseDto } from '../levels/dto/index.js';

@ApiTags('Tasks')
@Controller('tasks')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(Role.STUDENT, Role.ADMIN)
@ApiBearerAuth('JWT-auth')
export class TasksController {
  constructor(private readonly tasksService: TasksService) {}

  @Get(':id')
  @ApiOperation({
    summary: 'Get task details and levels breakdown',
    description:
      'Fetches task information, the list of grouped levels, and the student level progress for each game.',
  })
  @ApiResponse({
    status: 200,
    description: 'Task details with level breakdown and student game progress.',
    type: TaskDetailResponseDto,
  })
  @ApiResponse({
    status: 403,
    description: 'Forbidden if student is not enrolled in the class for this task.',
    type: ErrorResponseDto,
  })
  @ApiResponse({
    status: 404,
    description: 'Not found if task does not exist or is not assigned.',
    type: ErrorResponseDto,
  })
  async getTaskDetails(
    @CurrentUser() user: SanitizedUser,
    @Param('id', ParseIntPipe) taskId: number,
  ) {
    return this.tasksService.getTaskDetails(user.id, taskId);
  }
}
