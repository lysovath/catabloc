import { describe, it, expect, beforeEach, vi } from 'vitest';
import { HttpStatus } from '@nestjs/common';
import { HTTP_CODE_METADATA } from '@nestjs/common/constants.js';
import { Role } from '@prisma/client';
import { ROLES_KEY } from '../auth/index.js';
import type { SanitizedUser } from '../users/index.js';
import { ClassInvitationsController } from './class-invitations.controller.js';
import { ClassInvitationsService } from './class-invitations.service.js';

describe('ClassInvitationsController', () => {
  let controller: ClassInvitationsController;
  let service: {
    createInvitation: ReturnType<typeof vi.fn>;
    listInvitations: ReturnType<typeof vi.fn>;
    revokeInvitation: ReturnType<typeof vi.fn>;
    previewInvitation: ReturnType<typeof vi.fn>;
    joinByInvitation: ReturnType<typeof vi.fn>;
  };

  const teacherUser: SanitizedUser = {
    id: 2,
    email: 'teacher@catabloc.com',
    username: 'prof_cat',
    role: Role.TEACHER,
    isEmailVerified: true,
    xp: 0,
    streak: 0,
    level: 1,
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  const studentUser: SanitizedUser = {
    ...teacherUser,
    id: 10,
    email: 'student@catabloc.com',
    username: 'code_cat',
    role: Role.STUDENT,
  };

  beforeEach(() => {
    service = {
      createInvitation: vi.fn(),
      listInvitations: vi.fn(),
      revokeInvitation: vi.fn(),
      previewInvitation: vi.fn(),
      joinByInvitation: vi.fn(),
    };

    controller = new ClassInvitationsController(
      service as unknown as ClassInvitationsService,
    );
  });

  it('should delegate createInvitation to service', async () => {
    const dto = { expiresAt: '2027-01-01T00:00:00.000Z' };
    const mockResponse = { id: 1, token: 'uuid-v4' };
    service.createInvitation.mockResolvedValue(mockResponse);

    const result = await controller.createInvitation(teacherUser, 5, dto);

    expect(service.createInvitation).toHaveBeenCalledWith(
      2,
      Role.TEACHER,
      5,
      dto,
    );
    expect(result).toBe(mockResponse);
  });

  it('should delegate listInvitations to service', async () => {
    const mockList = [{ id: 1 }];
    service.listInvitations.mockResolvedValue(mockList);

    const result = await controller.listInvitations(teacherUser, 5);

    expect(service.listInvitations).toHaveBeenCalledWith(2, Role.TEACHER, 5);
    expect(result).toBe(mockList);
  });

  it('should delegate revokeInvitation to service', async () => {
    const mockRes = { deleted: true, id: 7 };
    service.revokeInvitation.mockResolvedValue(mockRes);

    const result = await controller.revokeInvitation(teacherUser, 5, 7);

    expect(service.revokeInvitation).toHaveBeenCalledWith(
      2,
      Role.TEACHER,
      5,
      7,
    );
    expect(result).toBe(mockRes);
  });

  it('should delegate previewInvitation to service', async () => {
    const token = '550e8400-e29b-41d4-a716-446655440000';
    const mockPreview = { token, classId: 5 };
    service.previewInvitation.mockResolvedValue(mockPreview);

    const result = await controller.previewInvitation(studentUser, token);

    expect(service.previewInvitation).toHaveBeenCalledWith(10, token);
    expect(result).toBe(mockPreview);
  });

  it('should delegate joinByInvitation to service', async () => {
    const token = '550e8400-e29b-41d4-a716-446655440000';
    const mockJoin = { classId: 5, alreadyEnrolled: false };
    service.joinByInvitation.mockResolvedValue(mockJoin);

    const result = await controller.joinByInvitation(studentUser, token);

    expect(service.joinByInvitation).toHaveBeenCalledWith(10, token);
    expect(result).toBe(mockJoin);
  });

  it('should configure expected @Roles and @HttpCode metadata', () => {
    const getHandlerMeta = (key: string, methodName: keyof ClassInvitationsController) => {
      const descriptor = Object.getOwnPropertyDescriptor(
        ClassInvitationsController.prototype,
        methodName,
      );
      return Reflect.getMetadata(key, descriptor?.value);
    };

    expect(getHandlerMeta(ROLES_KEY, 'createInvitation')).toEqual([
      Role.TEACHER,
      Role.ADMIN,
    ]);
    expect(getHandlerMeta(ROLES_KEY, 'listInvitations')).toEqual([
      Role.TEACHER,
      Role.ADMIN,
    ]);
    expect(getHandlerMeta(ROLES_KEY, 'revokeInvitation')).toEqual([
      Role.TEACHER,
      Role.ADMIN,
    ]);
    expect(getHandlerMeta(ROLES_KEY, 'joinByInvitation')).toEqual([
      Role.STUDENT,
      Role.ADMIN,
    ]);
    expect(getHandlerMeta(HTTP_CODE_METADATA, 'joinByInvitation')).toBe(
      HttpStatus.OK,
    );
    expect(getHandlerMeta(ROLES_KEY, 'previewInvitation')).toBeUndefined();
  });
});
