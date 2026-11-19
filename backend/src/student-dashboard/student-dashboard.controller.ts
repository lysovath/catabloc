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
import { StudentDashboardService } from './student-dashboard.service.js';
import {
  GetClassTasksQueryDto,
  StudentDashboardResponseDto,
  ClassDetailResponseDto,
  TaskSummaryItemDto,
  TaskDetailResponseDto,
} from './dto/index.js';
import { ErrorResponseDto } from '../levels/dto/index.js';

@ApiTags('Student Dashboard')
@Controller('student-dashboard')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(Role.STUDENT, Role.ADMIN)
@ApiBearerAuth('JWT-auth')
export class StudentDashboardController {
  constructor(
    private readonly studentDashboardService: StudentDashboardService,
  ) {}

  @Get()
  @ApiOperation({
    summary: 'Get student dashboard overview',
    description:
      'Fetches all classes the authenticated student is enrolled in with completion stats, plus upcoming incomplete tasks.',
  })
  @ApiResponse({
    status: 200,
    description: 'Student dashboard overview with enrolled classes and upcoming tasks.',
    type: StudentDashboardResponseDto,
  })
  async getDashboard(@CurrentUser() user: SanitizedUser) {
    return this.studentDashboardService.getDashboard(user.id);
  }

  @Get('classes/:id')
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
    description: 'Forbidden if the student is not enrolled in the class.',
    type: ErrorResponseDto,
  })
  @ApiResponse({
    status: 404,
    description: 'Not found if the class does not exist.',
    type: ErrorResponseDto,
  })
  async getClassDetails(
    @CurrentUser() user: SanitizedUser,
    @Param('id', ParseIntPipe) classId: number,
  ) {
    return this.studentDashboardService.getClassDetails(user.id, classId);
  }

  @Get('classes/:id/tasks')
  @ApiOperation({
    summary: 'Get assigned tasks for a class',
    description:
      'Fetches all tasks assigned to a class with progress and optional status filter (ALL, COMPLETED, IN_PROGRESS, NOT_STARTED, OVERDUE).',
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
    return this.studentDashboardService.getClassTasks(user.id, classId, query);
  }

  @Get('tasks/:id')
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
    return this.studentDashboardService.getTaskDetails(user.id, taskId);
  }
}
