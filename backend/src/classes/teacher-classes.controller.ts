import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiResponse,
  ApiTags,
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
import type { SanitizedUser } from '../users/index.js';
import { ClassesService } from './classes.service.js';
import {
  CreateClassDto,
  DeleteClassResponseDto,
  TeacherClassDetailDto,
  TeacherClassResponseDto,
  UpdateClassDto,
} from './dto/index.js';

@ApiTags('Classes (Teacher)')
@Controller('classes')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(Role.TEACHER, Role.ADMIN)
@ApiBearerAuth('JWT-auth')
export class TeacherClassesController {
  constructor(private readonly classesService: ClassesService) {}

  @Post()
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

  @Get('me')
  @ApiOperation({
    summary: 'Get classrooms owned by the current teacher',
    description:
      'Lists all classrooms created by the authenticated user (TEACHER or ADMIN).',
  })
  @ApiResponse({
    status: 200,
    description: 'List of classrooms owned by the current user.',
    type: [TeacherClassResponseDto],
  })
  @ApiResponse({
    status: 403,
    description: 'Forbidden. Requires TEACHER or ADMIN role.',
    type: ErrorResponseDto,
  })
  async getTeacherClasses(
    @CurrentUser() user: SanitizedUser,
  ): Promise<TeacherClassResponseDto[]> {
    return this.classesService.getTeacherClasses(user.id);
  }

  @Get('me/:id')
  @ApiOperation({
    summary: 'Get details of a classroom owned by the current teacher',
    description:
      'Fetches classroom details, counts, and enrolled students. Strictly requires classroom ownership.',
  })
  @ApiResponse({
    status: 200,
    description: 'Classroom details and enrolled students.',
    type: TeacherClassDetailDto,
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
  async getTeacherClassById(
    @CurrentUser() user: SanitizedUser,
    @Param('id', ParseIntPipe) classId: number,
  ): Promise<TeacherClassDetailDto> {
    return this.classesService.getTeacherClassById(user.id, classId);
  }

  @Patch(':id')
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
