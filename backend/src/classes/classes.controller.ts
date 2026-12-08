import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Query,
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
  CurrentUser,
  JwtAuthGuard,
  Roles,
  RolesGuard,
} from '../auth/index.js';
import {
  ErrorResponseDto,
  ValidationErrorResponseDto,
} from '../levels/dto/index.js';
import { GetClassTasksQueryDto, TaskSummaryItemDto } from '../tasks/dto/index.js';
import { TasksService } from '../tasks/tasks.service.js';
import type { SanitizedUser } from '../users/index.js';
import { ClassesService } from './classes.service.js';
import {
  ClassDetailResponseDto,
  ClassSummaryDto,
  CreateClassDto,
  DeleteClassResponseDto,
  TeacherClassDetailDto,
  TeacherClassResponseDto,
  UpdateClassDto,
} from './dto/index.js';

@ApiTags('Classes')
@ApiExtraModels(
  ClassSummaryDto,
  TeacherClassResponseDto,
  ClassDetailResponseDto,
  TeacherClassDetailDto,
)
@Controller('classes')
@UseGuards(JwtAuthGuard, RolesGuard)
@ApiBearerAuth('JWT-auth')
export class ClassesController {
  constructor(
    private readonly classesService: ClassesService,
    private readonly tasksService: TasksService,
  ) {}

  @Post()
  @Roles(Role.TEACHER, Role.ADMIN)
  @ApiOperation({
    summary: 'Create a new classroom',
    description:
      'Creates a classroom owned by the authenticated teacher (or admin). Auto-generates an 8-character unique code if omitted.',
  })
  @ApiResponse({
    status: 201,
    description: 'Classroom created successfully.',
    type: TeacherClassResponseDto,
  })
  @ApiResponse({
    status: 400,
    description: 'Validation failed.',
    type: ValidationErrorResponseDto,
  })
  @ApiResponse({
    status: 403,
    description: 'Forbidden. Requires TEACHER or ADMIN role.',
    type: ErrorResponseDto,
  })
  @ApiResponse({
    status: 409,
    description: 'Classroom code is already in use.',
    type: ErrorResponseDto,
  })
  async createClass(
    @CurrentUser() user: SanitizedUser,
    @Body() dto: CreateClassDto,
  ): Promise<TeacherClassResponseDto> {
    return this.classesService.createClass(user.id, dto);
  }

  @Get()
  @Roles(Role.STUDENT, Role.TEACHER, Role.ADMIN)
  @ApiOperation({
    summary: 'Get classes for current user (role-dispatched)',
    description:
      'For STUDENT: returns enrolled classes with completion metrics. For TEACHER/ADMIN: returns classrooms created by the current user.',
  })
  @ApiResponse({
    status: 200,
    description:
      'List of enrolled classes (STUDENT) or owned classrooms (TEACHER/ADMIN).',
    schema: {
      oneOf: [
        { type: 'array', items: { $ref: getSchemaPath(ClassSummaryDto) } },
        {
          type: 'array',
          items: { $ref: getSchemaPath(TeacherClassResponseDto) },
        },
      ],
    },
  })
  async getClasses(
    @CurrentUser() user: SanitizedUser,
  ): Promise<ClassSummaryDto[] | TeacherClassResponseDto[]> {
    if (user.role === Role.STUDENT) {
      return this.classesService.getEnrolledClasses(user.id);
    }
    return this.classesService.getTeacherClasses(user.id);
  }

  @Get(':id')
  @Roles(Role.STUDENT, Role.TEACHER, Role.ADMIN)
  @ApiOperation({
    summary: 'Get class details by ID (role-dispatched)',
    description:
      'For STUDENT: returns enrolled class details and completion stats. For TEACHER/ADMIN: returns owned classroom details and enrolled students.',
  })
  @ApiResponse({
    status: 200,
    description:
      'Class details for enrolled student or owning teacher/admin.',
    schema: {
      oneOf: [
        { $ref: getSchemaPath(ClassDetailResponseDto) },
        { $ref: getSchemaPath(TeacherClassDetailDto) },
      ],
    },
  })
  @ApiResponse({
    status: 403,
    description:
      'Forbidden if student is not enrolled or classroom does not belong to the requesting teacher/admin.',
    type: ErrorResponseDto,
  })
  @ApiResponse({
    status: 404,
    description: 'Not found if class does not exist.',
    type: ErrorResponseDto,
  })
  async getClassById(
    @CurrentUser() user: SanitizedUser,
    @Param('id', ParseIntPipe) classId: number,
  ): Promise<ClassDetailResponseDto | TeacherClassDetailDto> {
    if (user.role === Role.STUDENT) {
      return this.classesService.getClassDetails(user.id, classId);
    }
    return this.classesService.getTeacherClassById(user.id, classId);
  }

  @Get(':id/tasks')
  @Roles(Role.STUDENT, Role.ADMIN)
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

  @Patch(':id')
  @Roles(Role.TEACHER, Role.ADMIN)
  @ApiOperation({
    summary: 'Update a classroom',
    description:
      'Updates classroom name or description. Strictly verifies that the classroom belongs to the requesting user.',
  })
  @ApiResponse({
    status: 200,
    description: 'Classroom updated successfully.',
    type: TeacherClassResponseDto,
  })
  @ApiResponse({
    status: 400,
    description: 'Validation failed or invalid class ID.',
    type: ValidationErrorResponseDto,
  })
  @ApiResponse({
    status: 403,
    description: 'Forbidden if the classroom does not belong to the user.',
    type: ErrorResponseDto,
  })
  @ApiResponse({
    status: 404,
    description: 'Classroom not found.',
    type: ErrorResponseDto,
  })
  async updateClass(
    @CurrentUser() user: SanitizedUser,
    @Param('id', ParseIntPipe) classId: number,
    @Body() dto: UpdateClassDto,
  ): Promise<TeacherClassResponseDto> {
    return this.classesService.updateClass(user.id, classId, dto);
  }

  @Delete(':id')
  @Roles(Role.TEACHER, Role.ADMIN)
  @ApiOperation({
    summary: 'Delete a classroom',
    description:
      'Deletes a classroom (cascading enrollments, tasks, and invitations). Strictly verifies that the classroom belongs to the requesting user.',
  })
  @ApiResponse({
    status: 200,
    description: 'Classroom deleted successfully.',
    type: DeleteClassResponseDto,
  })
  @ApiResponse({
    status: 403,
    description: 'Forbidden if the classroom does not belong to the user.',
    type: ErrorResponseDto,
  })
  @ApiResponse({
    status: 404,
    description: 'Classroom not found.',
    type: ErrorResponseDto,
  })
  async deleteClass(
    @CurrentUser() user: SanitizedUser,
    @Param('id', ParseIntPipe) classId: number,
  ): Promise<DeleteClassResponseDto> {
    return this.classesService.deleteClass(user.id, classId);
  }
}
