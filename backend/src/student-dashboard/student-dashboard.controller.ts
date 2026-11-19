import {
  Controller,
  Get,
  UseGuards,
  Query,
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
  StudentDashboardResponseDto,
  UpcomingTaskDto,
} from './dto/index.js';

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

  @Get('upcoming-tasks')
  @ApiOperation({
    summary: 'Get upcoming deadline-driven tasks',
    description:
      'Fetches upcoming incomplete tasks with future deadlines across all enrolled classes, sorted ascending by nearest deadline.',
  })
  @ApiResponse({
    status: 200,
    description: 'List of upcoming tasks.',
    type: [UpcomingTaskDto],
  })
  async getUpcomingTasks(@CurrentUser() user: SanitizedUser) {
    return this.studentDashboardService.getUpcomingTasks(user.id);
  }
}
