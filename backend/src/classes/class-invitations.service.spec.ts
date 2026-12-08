import { describe, it, expect, beforeEach, vi } from 'vitest';
import {
  BadRequestException,
  ForbiddenException,
  GoneException,
  NotFoundException,
} from '@nestjs/common';
import { Prisma, Role } from '@prisma/client';
import { ClassInvitationsService } from './class-invitations.service.js';

const UUID_V4_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

describe('ClassInvitationsService', () => {
  let service: ClassInvitationsService;
  let configValues: Record<string, string | undefined>;
  let configService: {
    get: ReturnType<typeof vi.fn>;
  };
  let tx: {
    $queryRaw: ReturnType<typeof vi.fn>;
    classInvitation: {
      count: ReturnType<typeof vi.fn>;
      create: ReturnType<typeof vi.fn>;
    };
  };
  let prisma: {
    $transaction: ReturnType<typeof vi.fn>;
    class: {
      findUnique: ReturnType<typeof vi.fn>;
    };
    classInvitation: {
      findMany: ReturnType<typeof vi.fn>;
      findFirst: ReturnType<typeof vi.fn>;
      findUnique: ReturnType<typeof vi.fn>;
      delete: ReturnType<typeof vi.fn>;
    };
    classEnrollment: {
      findUnique: ReturnType<typeof vi.fn>;
      create: ReturnType<typeof vi.fn>;
    };
  };

  beforeEach(() => {
    configValues = {};
    configService = {
      get: vi.fn((key: string) => configValues[key]),
    };

    tx = {
      $queryRaw: vi.fn().mockResolvedValue([{ id: 2 }]),
      classInvitation: {
        count: vi.fn().mockResolvedValue(0),
        create: vi.fn(),
      },
    };

    prisma = {
      $transaction: vi.fn((cb: (client: typeof tx) => Promise<unknown>) =>
        cb(tx),
      ),
      class: {
        findUnique: vi.fn(),
      },
      classInvitation: {
        findMany: vi.fn(),
        findFirst: vi.fn(),
        findUnique: vi.fn(),
        delete: vi.fn(),
      },
      classEnrollment: {
        findUnique: vi.fn(),
        create: vi.fn(),
      },
    };

    service = new ClassInvitationsService(
      prisma as any,
      configService as any,
    );
  });

  describe('createInvitation', () => {
    it('should create a never-expiring UUIDv4 invitation when expiresAt is omitted', async () => {
      configValues.FRONTEND_URL = 'https://app.catabloc.tech/';
      prisma.class.findUnique.mockResolvedValue({ id: 10, teacherId: 2 });

      const now = new Date();
      tx.classInvitation.create.mockImplementation(async ({ data }) => ({
        id: 1,
        token: data.token,
        classId: data.classId,
        createdById: data.createdById,
        expiresAt: data.expiresAt,
        createdAt: now,
      }));

      const result = await service.createInvitation(2, Role.TEACHER, 10, {});

      expect(result.token).toMatch(UUID_V4_REGEX);
      expect(result.inviteUrl).toBe(
        `https://app.catabloc.tech/join/${result.token}`,
      );
      expect(result.classId).toBe(10);
      expect(result.createdById).toBe(2);
      expect(result.expiresAt).toBeNull();
      expect(result.isExpired).toBe(false);
      expect(tx.classInvitation.count).toHaveBeenCalledWith({
        where: {
          createdById: 2,
          OR: [{ expiresAt: null }, { expiresAt: { gt: expect.any(Date) } }],
        },
      });
    });

    it('should create an invitation with a future expiration date', async () => {
      const futureIso = new Date(Date.now() + 86_400_000).toISOString();
      prisma.class.findUnique.mockResolvedValue({ id: 10, teacherId: 2 });
      tx.classInvitation.create.mockImplementation(async ({ data }) => ({
        id: 2,
        token: data.token,
        classId: data.classId,
        createdById: data.createdById,
        expiresAt: data.expiresAt,
        createdAt: new Date(),
      }));

      const result = await service.createInvitation(2, Role.TEACHER, 10, {
        expiresAt: futureIso,
      });

      expect(result.expiresAt).toEqual(new Date(futureIso));
      expect(result.isExpired).toBe(false);
      expect(result.inviteUrl).toBe(`http://localhost:5173/join/${result.token}`);
    });

    it('should throw BadRequestException when expiresAt is in the past', async () => {
      const pastIso = new Date(Date.now() - 60_000).toISOString();
      prisma.class.findUnique.mockResolvedValue({ id: 10, teacherId: 2 });

      await expect(
        service.createInvitation(2, Role.TEACHER, 10, { expiresAt: pastIso }),
      ).rejects.toThrow(BadRequestException);
      expect(prisma.$transaction).not.toHaveBeenCalled();
    });

    it('should throw NotFoundException if class does not exist', async () => {
      prisma.class.findUnique.mockResolvedValue(null);

      await expect(
        service.createInvitation(2, Role.TEACHER, 999, {}),
      ).rejects.toThrow(NotFoundException);
    });

    it('should throw ForbiddenException if another teacher owns the class', async () => {
      prisma.class.findUnique.mockResolvedValue({ id: 10, teacherId: 99 });

      await expect(
        service.createInvitation(2, Role.TEACHER, 10, {}),
      ).rejects.toThrow(ForbiddenException);
    });

    it('should allow ADMIN to create an invitation for any class', async () => {
      prisma.class.findUnique.mockResolvedValue({ id: 10, teacherId: 99 });
      tx.classInvitation.create.mockImplementation(async ({ data }) => ({
        id: 3,
        token: data.token,
        classId: data.classId,
        createdById: data.createdById,
        expiresAt: null,
        createdAt: new Date(),
      }));

      const result = await service.createInvitation(1, Role.ADMIN, 10, {});
      expect(result.createdById).toBe(1);
      expect(result.classId).toBe(10);
    });

    it('should enforce the default active link limit of 10 per user', async () => {
      prisma.class.findUnique.mockResolvedValue({ id: 10, teacherId: 2 });
      tx.classInvitation.count.mockResolvedValue(10);

      await expect(
        service.createInvitation(2, Role.TEACHER, 10, {}),
      ).rejects.toThrow(BadRequestException);
      expect(tx.classInvitation.create).not.toHaveBeenCalled();
    });

    it('should respect custom MAX_INVITATION_LINKS_PER_USER env limit', async () => {
      configValues.MAX_INVITATION_LINKS_PER_USER = '3';
      prisma.class.findUnique.mockResolvedValue({ id: 10, teacherId: 2 });
      tx.classInvitation.count.mockResolvedValue(3);

      await expect(
        service.createInvitation(2, Role.TEACHER, 10, {}),
      ).rejects.toThrow('You have reached the maximum limit of 3 active invitation links');
    });
  });

  describe('listInvitations', () => {
    it('should return classroom invitations with isExpired and inviteUrl', async () => {
      configValues.CORS_ORIGINS = 'https://catabloc.tech,http://localhost:5173';
      prisma.class.findUnique.mockResolvedValue({ id: 10, teacherId: 2 });

      const pastDate = new Date(Date.now() - 10_000);
      const futureDate = new Date(Date.now() + 60_000);
      prisma.classInvitation.findMany.mockResolvedValue([
        {
          id: 1,
          token: '550e8400-e29b-41d4-a716-446655440001',
          classId: 10,
          createdById: 2,
          expiresAt: pastDate,
          createdAt: new Date(),
        },
        {
          id: 2,
          token: '550e8400-e29b-41d4-a716-446655440002',
          classId: 10,
          createdById: 2,
          expiresAt: futureDate,
          createdAt: new Date(),
        },
        {
          id: 3,
          token: '550e8400-e29b-41d4-a716-446655440003',
          classId: 10,
          createdById: 2,
          expiresAt: null,
          createdAt: new Date(),
        },
      ]);

      const result = await service.listInvitations(2, Role.TEACHER, 10);

      expect(result).toHaveLength(3);
      expect(result[0].isExpired).toBe(true);
      expect(result[0].inviteUrl).toBe(
        'https://catabloc.tech/join/550e8400-e29b-41d4-a716-446655440001',
      );
      expect(result[1].isExpired).toBe(false);
      expect(result[2].isExpired).toBe(false);
    });
  });

  describe('revokeInvitation', () => {
    it('should delete the invitation row from database when revoked', async () => {
      prisma.class.findUnique.mockResolvedValue({ id: 10, teacherId: 2 });
      prisma.classInvitation.findFirst.mockResolvedValue({ id: 42 });
      prisma.classInvitation.delete.mockResolvedValue({ id: 42 });

      const result = await service.revokeInvitation(2, Role.TEACHER, 10, 42);

      expect(prisma.classInvitation.findFirst).toHaveBeenCalledWith({
        where: { id: 42, classId: 10 },
        select: { id: true },
      });
      expect(prisma.classInvitation.delete).toHaveBeenCalledWith({
        where: { id: 42 },
      });
      expect(result).toEqual({ deleted: true, id: 42 });
    });

    it('should throw NotFoundException if invitation does not exist in class', async () => {
      prisma.class.findUnique.mockResolvedValue({ id: 10, teacherId: 2 });
      prisma.classInvitation.findFirst.mockResolvedValue(null);

      await expect(
        service.revokeInvitation(2, Role.TEACHER, 10, 42),
      ).rejects.toThrow(NotFoundException);
      expect(prisma.classInvitation.delete).not.toHaveBeenCalled();
    });
  });

  describe('previewInvitation', () => {
    it('should return classroom metadata and enrollment flag for a valid token', async () => {
      const token = '550e8400-e29b-41d4-a716-446655440000';
      prisma.classInvitation.findUnique.mockResolvedValue({
        id: 1,
        token,
        classId: 10,
        expiresAt: null,
        class: {
          id: 10,
          name: 'Algorithms 101',
          description: 'Intro class',
          teacher: { id: 2, username: 'prof_cat' },
        },
      });
      prisma.classEnrollment.findUnique.mockResolvedValue({ id: 55 });

      const result = await service.previewInvitation(20, token);

      expect(result).toEqual({
        token,
        classId: 10,
        className: 'Algorithms 101',
        classDescription: 'Intro class',
        teacher: { id: 2, username: 'prof_cat' },
        expiresAt: null,
        alreadyEnrolled: true,
      });
    });

    it('should throw NotFoundException if token is revoked or unknown', async () => {
      prisma.classInvitation.findUnique.mockResolvedValue(null);

      await expect(
        service.previewInvitation(20, '550e8400-e29b-41d4-a716-446655440000'),
      ).rejects.toThrow(NotFoundException);
    });

    it('should throw GoneException if invitation is expired', async () => {
      prisma.classInvitation.findUnique.mockResolvedValue({
        id: 1,
        token: '550e8400-e29b-41d4-a716-446655440000',
        classId: 10,
        expiresAt: new Date(Date.now() - 1000),
        class: {
          id: 10,
          name: 'Algorithms 101',
          description: null,
          teacher: { id: 2, username: 'prof_cat' },
        },
      });

      await expect(
        service.previewInvitation(20, '550e8400-e29b-41d4-a716-446655440000'),
      ).rejects.toThrow(GoneException);
    });
  });

  describe('joinByInvitation', () => {
    const token = '550e8400-e29b-41d4-a716-446655440000';

    it('should enroll a student when not yet enrolled', async () => {
      const enrolledAt = new Date('2026-12-01T14:00:00Z');
      prisma.classInvitation.findUnique.mockResolvedValue({
        id: 1,
        token,
        classId: 10,
        expiresAt: null,
        class: { id: 10, name: 'Algorithms 101', teacherId: 2 },
      });
      prisma.classEnrollment.findUnique.mockResolvedValue(null);
      prisma.classEnrollment.create.mockResolvedValue({
        id: 8,
        classId: 10,
        studentId: 20,
        enrolledAt,
      });

      const result = await service.joinByInvitation(20, token);

      expect(result).toEqual({
        classId: 10,
        className: 'Algorithms 101',
        enrolledAt,
        alreadyEnrolled: false,
      });
    });

    it('should return idempotently when student is already enrolled', async () => {
      const enrolledAt = new Date('2026-11-01T10:00:00Z');
      prisma.classInvitation.findUnique.mockResolvedValue({
        id: 1,
        token,
        classId: 10,
        expiresAt: null,
        class: { id: 10, name: 'Algorithms 101', teacherId: 2 },
      });
      prisma.classEnrollment.findUnique.mockResolvedValue({
        id: 8,
        classId: 10,
        studentId: 20,
        enrolledAt,
      });

      const result = await service.joinByInvitation(20, token);

      expect(prisma.classEnrollment.create).not.toHaveBeenCalled();
      expect(result).toEqual({
        classId: 10,
        className: 'Algorithms 101',
        enrolledAt,
        alreadyEnrolled: true,
      });
    });

    it('should handle concurrent P2002 enrollment creation idempotently', async () => {
      const enrolledAt = new Date('2026-12-01T14:00:00Z');
      prisma.classInvitation.findUnique.mockResolvedValue({
        id: 1,
        token,
        classId: 10,
        expiresAt: null,
        class: { id: 10, name: 'Algorithms 101', teacherId: 2 },
      });
      prisma.classEnrollment.findUnique
        .mockResolvedValueOnce(null)
        .mockResolvedValueOnce({
          id: 8,
          classId: 10,
          studentId: 20,
          enrolledAt,
        });

      const uniqueError = new Prisma.PrismaClientKnownRequestError(
        'Unique constraint failed',
        { code: 'P2002', clientVersion: '6.4.1' },
      );
      prisma.classEnrollment.create.mockRejectedValue(uniqueError);

      const result = await service.joinByInvitation(20, token);

      expect(result).toEqual({
        classId: 10,
        className: 'Algorithms 101',
        enrolledAt,
        alreadyEnrolled: true,
      });
    });

    it('should throw BadRequestException if class teacher attempts to join own class', async () => {
      prisma.classInvitation.findUnique.mockResolvedValue({
        id: 1,
        token,
        classId: 10,
        expiresAt: null,
        class: { id: 10, name: 'Algorithms 101', teacherId: 2 },
      });

      await expect(service.joinByInvitation(2, token)).rejects.toThrow(
        BadRequestException,
      );
    });

    it('should throw GoneException if invitation has expired', async () => {
      prisma.classInvitation.findUnique.mockResolvedValue({
        id: 1,
        token,
        classId: 10,
        expiresAt: new Date(Date.now() - 5000),
        class: { id: 10, name: 'Algorithms 101', teacherId: 2 },
      });

      await expect(service.joinByInvitation(20, token)).rejects.toThrow(
        GoneException,
      );
    });

    it('should throw NotFoundException if invitation was revoked', async () => {
      prisma.classInvitation.findUnique.mockResolvedValue(null);

      await expect(service.joinByInvitation(20, token)).rejects.toThrow(
        NotFoundException,
      );
    });
  });
});
