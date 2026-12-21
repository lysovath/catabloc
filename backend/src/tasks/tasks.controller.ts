import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseIntPipe,
  Patch,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiExtraModels,
  ApiOperation,
  ApiResponse,
  ApiTags,
  getSchemaPath,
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
import {
  DeleteTaskResponseDto,
  TaskDetailResponseDto,
  TeacherTaskResponseDto,
  UpdateTaskDto,
} from './dto/index.js';
import {
  ErrorResponseDto,
  ValidationErrorResponseDto,
} from '../levels/dto/index.js';

@ApiTags('Tasks')
@ApiExtraModels(TaskDetailResponseDto, TeacherTaskResponseDto)
@Controller('tasks')
@UseGuards(JwtAuthGuard, RolesGuard)
@ApiBearerAuth('JWT-auth')
export class TasksController {
  constructor(private readonly tasksService: TasksService) {}

  @Get(':id')
  @Roles(Role.STUDENT, Role.TEACHER, Role.ADMIN)
  @ApiOperation({
    summary: 'Get task details (role-dispatched)',
    description:
      'For STUDENT: returns assigned task details and per-level student progress. For TEACHER/ADMIN: returns full task details (including drafts) and ordered level metadata.',
  })
  @ApiResponse({
    status: 200,
    description:
      'Task details with student progress (STUDENT) or full task management details (TEACHER/ADMIN).',
    schema: {
      oneOf: [
        { $ref: getSchemaPath(TaskDetailResponseDto) },
        { $ref: getSchemaPath(TeacherTaskResponseDto) },
      ],
    },
  })
  @ApiResponse({
    status: 403,
    description:
      'Forbidden if student is not enrolled or teacher does not own the class (unless ADMIN).',
    type: ErrorResponseDto,
  })
  @ApiResponse({
    status: 404,
    description:
      'Not found if task does not exist (or is not assigned for STUDENT).',
    type: ErrorResponseDto,
  })
  async getTaskDetails(
    @CurrentUser() user: SanitizedUser,
    @Param('id', ParseIntPipe) taskId: number,
  ): Promise<TaskDetailResponseDto | TeacherTaskResponseDto> {
    if (user.role === Role.STUDENT) {
      return this.tasksService.getTaskDetails(user.id, taskId);
    }
    return this.tasksService.getTeacherTaskById(user.id, user.role, taskId);
  }

  @Patch(':id')
  @Roles(Role.TEACHER, Role.ADMIN)
  @ApiOperation({
    summary: 'Update a task',
    description:
      'Updates task metadata, toggles assignment status (automatically managing assignedAt), and/or replaces ordered attached levels atomically.',
  })
  @ApiResponse({
    status: 200,
    description: 'Task updated successfully.',
    type: TeacherTaskResponseDto,
  })
  @ApiResponse({
    status: 400,
    description: 'Validation failed, invalid/past dueDate, or duplicate levelIds.',
    type: ValidationErrorResponseDto,
  })
  @ApiResponse({
    status: 403,
    description:
      'Forbidden if user does not own the class or attempts to attach disallowed levels (unless ADMIN).',
    type: ErrorResponseDto,
  })
  @ApiResponse({
    status: 404,
    description: 'Task or one or more referenced levels not found.',
    type: ErrorResponseDto,
  })
  async updateTask(
    @CurrentUser() user: SanitizedUser,
    @Param('id', ParseIntPipe) taskId: number,
    @Body() dto: UpdateTaskDto,
  ): Promise<TeacherTaskResponseDto> {
    return this.tasksService.updateTask(user.id, user.role, taskId, dto);
  }

  @Delete(':id')
  @Roles(Role.TEACHER, Role.ADMIN)
  @ApiOperation({
    summary: 'Delete a task',
    description:
      'Deletes a task and cascades its TaskLevel associations. Strictly verifies class ownership (unless ADMIN).',
  })
  @ApiResponse({
    status: 200,
    description: 'Task deleted successfully.',
    type: DeleteTaskResponseDto,
  })
  @ApiResponse({
    status: 403,
    description:
      'Forbidden if user does not own the class for this task (unless ADMIN).',
    type: ErrorResponseDto,
  })
  @ApiResponse({
    status: 404,
    description: 'Task not found.',
    type: ErrorResponseDto,
  })
  async deleteTask(
    @CurrentUser() user: SanitizedUser,
    @Param('id', ParseIntPipe) taskId: number,
  ): Promise<DeleteTaskResponseDto> {
    return this.tasksService.deleteTask(user.id, user.role, taskId);
  }
}
