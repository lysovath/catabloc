import {
  Controller,
  Get,
  Param,
  Query,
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
import { ClassesService } from './classes.service.js';
import { TasksService } from '../tasks/tasks.service.js';
import { ClassSummaryDto, ClassDetailResponseDto } from './dto/index.js';
import { GetClassTasksQueryDto, TaskSummaryItemDto } from '../tasks/dto/index.js';
import { ErrorResponseDto } from '../levels/dto/index.js';

@ApiTags('Classes')
@Controller('classes')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(Role.STUDENT, Role.ADMIN)
@ApiBearerAuth('JWT-auth')
export class ClassesController {
  constructor(
    private readonly classesService: ClassesService,
    private readonly tasksService: TasksService,
  ) {}

  @Get()
  @ApiOperation({
    summary: 'Get all enrolled classes for current student',
    description:
      'Fetches all classes the authenticated student is enrolled in with completion metrics.',
  })
  @ApiResponse({
    status: 200,
    description: 'List of enrolled classes with progress stats.',
    type: [ClassSummaryDto],
  })
  async getEnrolledClasses(@CurrentUser() user: SanitizedUser) {
    return this.classesService.getEnrolledClasses(user.id);
  }

  @Get(':id')
  @ApiOperation({
    summary: 'Get class details and student completion stats',
    description:
      'Fetches details of a specific class including total assigned tasks, completed tasks, and student percentage.',
  })
  @ApiResponse({
    status: 200,
    description: 'Class details and student progress.',
    type: ClassDetailResponseDto,
  })
  @ApiResponse({
    status: 403,
    description: 'Forbidden if student is not enrolled in the class.',
    type: ErrorResponseDto,
  })
  @ApiResponse({
    status: 404,
    description: 'Not found if class does not exist.',
    type: ErrorResponseDto,
  })
  async getClassDetails(
    @CurrentUser() user: SanitizedUser,
    @Param('id', ParseIntPipe) classId: number,
  ) {
    return this.classesService.getClassDetails(user.id, classId);
  }

  @Get(':id/tasks')
  @ApiOperation({
    summary: 'Get assigned tasks for a class',
    description:
      'Fetches all tasks assigned to a class with student completion metrics and optional status filter (ALL, COMPLETED, IN_PROGRESS, NOT_STARTED, OVERDUE).',
  })
  @ApiResponse({
    status: 200,
    description: 'List of assigned tasks with student completion metrics.',
    type: [TaskSummaryItemDto],
  })
  @ApiResponse({
    status: 403,
    description: 'Forbidden if student is not enrolled in the class.',
    type: ErrorResponseDto,
  })
  @ApiResponse({
    status: 404,
    description: 'Not found if class does not exist.',
    type: ErrorResponseDto,
  })
  async getClassTasks(
    @CurrentUser() user: SanitizedUser,
    @Param('id', ParseIntPipe) classId: number,
    @Query() query: GetClassTasksQueryDto,
  ) {
    return this.tasksService.getClassTasks(user.id, classId, query);
  }
}
