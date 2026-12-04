import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseIntPipe,
  ParseUUIDPipe,
  Post,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiParam,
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
import { ClassInvitationsService } from './class-invitations.service.js';
import {
  ClassInvitationResponseDto,
  CreateClassInvitationDto,
  InvitationPreviewResponseDto,
  JoinClassResponseDto,
  RevokeClassInvitationResponseDto,
} from './dto/index.js';

@ApiTags('Class Invitations')
@Controller('classes')
@UseGuards(JwtAuthGuard, RolesGuard)
@ApiBearerAuth('JWT-auth')
export class ClassInvitationsController {
  constructor(
    private readonly classInvitationsService: ClassInvitationsService,
  ) {}

  @Get('invitations/:token')
  @ApiOperation({
    summary: 'Preview a classroom invitation link',
    description:
      'Validates a UUIDv4 invitation token and returns classroom metadata and enrollment status before joining.',
  })
  @ApiParam({
    name: 'token',
    description: 'UUIDv4 invitation token',
    example: '550e8400-e29b-41d4-a716-446655440000',
  })
  @ApiResponse({
    status: 200,
    description: 'Invitation is valid.',
    type: InvitationPreviewResponseDto,
  })
  @ApiResponse({
    status: 400,
    description: 'Invalid UUIDv4 token format.',
    type: ErrorResponseDto,
  })
  @ApiResponse({
    status: 404,
    description: 'Invitation link not found or has been revoked.',
    type: ErrorResponseDto,
  })
  @ApiResponse({
    status: 410,
    description: 'Invitation link has expired.',
    type: ErrorResponseDto,
  })
  async previewInvitation(
    @CurrentUser() user: SanitizedUser,
    @Param('token', new ParseUUIDPipe({ version: '4' })) token: string,
  ): Promise<InvitationPreviewResponseDto> {
    return this.classInvitationsService.previewInvitation(user.id, token);
  }

  @Post('invitations/:token/join')
  @Roles(Role.STUDENT, Role.ADMIN)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Join a classroom via invitation link',
    description:
      'Enrolls the authenticated student (or admin) into the classroom associated with the UUIDv4 token. Idempotent if already enrolled.',
  })
  @ApiParam({
    name: 'token',
    description: 'UUIDv4 invitation token',
    example: '550e8400-e29b-41d4-a716-446655440000',
  })
  @ApiResponse({
    status: 200,
    description: 'Successfully joined (or already enrolled in) the classroom.',
    type: JoinClassResponseDto,
  })
  @ApiResponse({
    status: 400,
    description: 'Invalid UUIDv4 token or teacher attempting to join own class.',
    type: ErrorResponseDto,
  })
  @ApiResponse({
    status: 403,
    description: 'Forbidden. Requires STUDENT or ADMIN role.',
    type: ErrorResponseDto,
  })
  @ApiResponse({
    status: 404,
    description: 'Invitation link not found or has been revoked.',
    type: ErrorResponseDto,
  })
  @ApiResponse({
    status: 410,
    description: 'Invitation link has expired.',
    type: ErrorResponseDto,
  })
  async joinByInvitation(
    @CurrentUser() user: SanitizedUser,
    @Param('token', new ParseUUIDPipe({ version: '4' })) token: string,
  ): Promise<JoinClassResponseDto> {
    return this.classInvitationsService.joinByInvitation(user.id, token);
  }

  @Post(':id/invitations')
  @Roles(Role.TEACHER, Role.ADMIN)
  @ApiOperation({
    summary: 'Create a classroom invitation link',
    description:
      'Generates a UUIDv4 invitation link for a classroom with an optional expiration date (or null/omitted for never-expiring), subject to per-user active link limit.',
  })
  @ApiResponse({
    status: 201,
    description: 'Invitation link created successfully.',
    type: ClassInvitationResponseDto,
  })
  @ApiResponse({
    status: 400,
    description:
      'Validation error, past expiration date, or active invitation link limit reached.',
    type: ValidationErrorResponseDto,
  })
  @ApiResponse({
    status: 403,
    description: 'Forbidden if user does not own the classroom (unless ADMIN).',
    type: ErrorResponseDto,
  })
  @ApiResponse({
    status: 404,
    description: 'Classroom not found.',
    type: ErrorResponseDto,
  })
  async createInvitation(
    @CurrentUser() user: SanitizedUser,
    @Param('id', ParseIntPipe) classId: number,
    @Body() dto: CreateClassInvitationDto,
  ): Promise<ClassInvitationResponseDto> {
    return this.classInvitationsService.createInvitation(
      user.id,
      user.role,
      classId,
      dto,
    );
  }

  @Get(':id/invitations')
  @Roles(Role.TEACHER, Role.ADMIN)
  @ApiOperation({
    summary: 'List invitation links for a classroom',
    description:
      'Lists all invitation links for the classroom owned by the teacher (or any classroom for ADMIN).',
  })
  @ApiResponse({
    status: 200,
    description: 'List of classroom invitation links.',
    type: [ClassInvitationResponseDto],
  })
  @ApiResponse({
    status: 403,
    description: 'Forbidden if user does not own the classroom (unless ADMIN).',
    type: ErrorResponseDto,
  })
  @ApiResponse({
    status: 404,
    description: 'Classroom not found.',
    type: ErrorResponseDto,
  })
  async listInvitations(
    @CurrentUser() user: SanitizedUser,
    @Param('id', ParseIntPipe) classId: number,
  ): Promise<ClassInvitationResponseDto[]> {
    return this.classInvitationsService.listInvitations(
      user.id,
      user.role,
      classId,
    );
  }

  @Delete(':id/invitations/:invitationId')
  @Roles(Role.TEACHER, Role.ADMIN)
  @ApiOperation({
    summary: 'Revoke a classroom invitation link',
    description:
      'Revokes an invitation link early by deleting its record from the database.',
  })
  @ApiResponse({
    status: 200,
    description: 'Invitation link revoked and deleted.',
    type: RevokeClassInvitationResponseDto,
  })
  @ApiResponse({
    status: 403,
    description: 'Forbidden if user does not own the classroom (unless ADMIN).',
    type: ErrorResponseDto,
  })
  @ApiResponse({
    status: 404,
    description: 'Classroom or invitation not found.',
    type: ErrorResponseDto,
  })
  async revokeInvitation(
    @CurrentUser() user: SanitizedUser,
    @Param('id', ParseIntPipe) classId: number,
    @Param('invitationId', ParseIntPipe) invitationId: number,
  ): Promise<RevokeClassInvitationResponseDto> {
    return this.classInvitationsService.revokeInvitation(
      user.id,
      user.role,
      classId,
      invitationId,
    );
  }
}
