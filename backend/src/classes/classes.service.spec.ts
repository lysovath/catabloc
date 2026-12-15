import { describe, it, expect, beforeEach, vi } from 'vitest';
import { ClassesService } from './classes.service.js';
import { LevelStatus, Prisma } from '@prisma/client';
import {
  ConflictException,
  ForbiddenException,
  InternalServerErrorException,
  NotFoundException,
} from '@nestjs/common';
import { TaskStatus } from '../tasks/dto/index.js';

describe('ClassesService', () => {
  let service: ClassesService;
  let tasksService: {
    computeTaskProgress: ReturnType<typeof vi.fn>;
  };
  let prisma: {
    classEnrollment: {
      findMany: ReturnType<typeof vi.fn>;
      findUnique: ReturnType<typeof vi.fn>;
    };
    class: {
      findUnique: ReturnType<typeof vi.fn>;
      findMany: ReturnType<typeof vi.fn>;
      create: ReturnType<typeof vi.fn>;
      update: ReturnType<typeof vi.fn>;
      delete: ReturnType<typeof vi.fn>;
    };
    userLevelProgress: {
      findMany: ReturnType<typeof vi.fn>;
    };
  };

  beforeEach(() => {
    prisma = {
      classEnrollment: {
        findMany: vi.fn(),
        findUnique: vi.fn(),
      },
      class: {
        findUnique: vi.fn(),
        findMany: vi.fn(),
        create: vi.fn(),
        update: vi.fn(),
        delete: vi.fn(),
      },
      userLevelProgress: {
        findMany: vi.fn(),
      },
    };

    tasksService = {
      computeTaskProgress: vi.fn(),
    };

    service = new ClassesService(prisma as any, tasksService as any);
  });

  describe('getEnrolledClasses', () => {
    it('should return empty array if student is not enrolled in any class', async () => {
      prisma.classEnrollment.findMany.mockResolvedValue([]);

      const result = await service.getEnrolledClasses(1);

      expect(result).toEqual([]);
      expect(prisma.userLevelProgress.findMany).not.toHaveBeenCalled();
    });

    it('should calculate completion percentage across tasks', async () => {
      prisma.classEnrollment.findMany.mockResolvedValue([
        {
          class: {
            id: 100,
            name: 'Algorithms',
            description: 'Learn DSA',
            teacher: { id: 2, username: 'prof' },
            tasks: [
              { id: 1, taskLevels: [{ levelId: 10 }] },
              { id: 2, taskLevels: [{ levelId: 11 }] },
            ],
          },
        },
      ]);

      prisma.userLevelProgress.findMany.mockResolvedValue([
        { levelId: 10, status: LevelStatus.COMPLETED },
      ]);

      tasksService.computeTaskProgress
        .mockReturnValueOnce({ status: TaskStatus.COMPLETED })
        .mockReturnValueOnce({ status: TaskStatus.IN_PROGRESS });

      const result = await service.getEnrolledClasses(10);

      expect(result).toHaveLength(1);
      expect(result[0]).toEqual({
        id: 100,
        name: 'Algorithms',
        description: 'Learn DSA',
        teacher: { id: 2, username: 'prof' },
        totalTasksAssigned: 2,
        totalTasksCompleted: 1,
        completionPercentage: 50,
      });
    });
  });

  describe('getClassDetails', () => {
    it('should throw NotFoundException if class does not exist', async () => {
      prisma.class.findUnique.mockResolvedValue(null);

      await expect(service.getClassDetails(10, 999)).rejects.toThrow(
        NotFoundException,
      );
    });

    it('should throw ForbiddenException if student is not enrolled', async () => {
      prisma.class.findUnique.mockResolvedValue({ id: 100 });
      prisma.classEnrollment.findUnique.mockResolvedValue(null);

      await expect(service.getClassDetails(10, 100)).rejects.toThrow(
        ForbiddenException,
      );
    });

    it('should return class detail and progress stats if student is enrolled', async () => {
      const enrolledAt = new Date('2026-09-01T00:00:00Z');
      prisma.class.findUnique.mockResolvedValue({
        id: 100,
        name: 'Algorithms',
        description: 'Learn DSA',
        teacher: { id: 2, username: 'prof' },
        tasks: [
          {
            id: 1,
            isAssigned: true,
            taskLevels: [{ levelId: 201 }],
          },
        ],
      });

      prisma.classEnrollment.findUnique.mockResolvedValue({
        id: 5,
        classId: 100,
        studentId: 10,
        enrolledAt,
      });

      prisma.userLevelProgress.findMany.mockResolvedValue([
        { levelId: 201, status: LevelStatus.COMPLETED },
      ]);

      tasksService.computeTaskProgress.mockReturnValue({
        status: TaskStatus.COMPLETED,
      });

      const result = await service.getClassDetails(10, 100);

      expect(result).toEqual({
        id: 100,
        name: 'Algorithms',
        description: 'Learn DSA',
        teacher: { id: 2, username: 'prof' },
        totalTasksAssigned: 1,
        totalTasksCompleted: 1,
        completionPercentage: 100,
        enrolledAt,
      });
    });
  });

  describe('createClass', () => {
    it('should create a classroom with an auto-generated 8-character code when omitted', async () => {
      const now = new Date('2026-12-04T15:00:00Z');
      prisma.class.create.mockImplementation(async ({ data }) => ({
        id: 1,
        name: data.name,
        description: data.description,
        code: data.code,
        teacherId: data.teacherId,
        teacher: { id: 2, username: 'prof' },
        _count: { enrollments: 0, tasks: 0, invitations: 0 },
        createdAt: now,
        updatedAt: now,
      }));

      const result = await service.createClass(2, {
        name: '  Algorithms 101  ',
        description: '  Intro class  ',
      });

      expect(result.id).toBe(1);
      expect(result.name).toBe('Algorithms 101');
      expect(result.description).toBe('Intro class');
      expect(result.code).toMatch(/^[A-Z0-9]{8}$/);
      expect(result.teacherId).toBe(2);
      expect(result.studentCount).toBe(0);
      expect(result.taskCount).toBe(0);
      expect(result.invitationCount).toBe(0);
    });

    it('should retry auto-generation on P2002 code collision', async () => {
      const now = new Date('2026-12-04T15:00:00Z');
      const uniqueError = new Prisma.PrismaClientKnownRequestError(
        'Unique constraint failed',
        { code: 'P2002', clientVersion: '6.4.1' },
      );

      prisma.class.create
        .mockRejectedValueOnce(uniqueError)
        .mockImplementationOnce(async ({ data }) => ({
          id: 2,
          name: data.name,
          description: null,
          code: data.code,
          teacherId: data.teacherId,
          teacher: { id: 2, username: 'prof' },
          _count: { enrollments: 0, tasks: 0, invitations: 0 },
          createdAt: now,
          updatedAt: now,
        }));

      const result = await service.createClass(2, { name: 'Retry Class' });

      expect(prisma.class.create).toHaveBeenCalledTimes(2);
      expect(result.id).toBe(2);
    });

    it('should throw InternalServerErrorException if auto-generation fails after max retries', async () => {
      const uniqueError = new Prisma.PrismaClientKnownRequestError(
        'Unique constraint failed',
        { code: 'P2002', clientVersion: '6.4.1' },
      );
      prisma.class.create.mockRejectedValue(uniqueError);

      await expect(
        service.createClass(2, { name: 'Collision Class' }),
      ).rejects.toThrow(InternalServerErrorException);
      expect(prisma.class.create).toHaveBeenCalledTimes(5);
    });

    it('should create with normalized custom code and throw ConflictException on duplicate custom code', async () => {
      const now = new Date('2026-12-04T15:00:00Z');
      prisma.class.create.mockImplementationOnce(async ({ data }) => ({
        id: 3,
        name: data.name,
        description: data.description,
        code: data.code,
        teacherId: data.teacherId,
        teacher: { id: 2, username: 'prof' },
        _count: { enrollments: 0, tasks: 0, invitations: 0 },
        createdAt: now,
        updatedAt: now,
      }));

      const created = await service.createClass(2, {
        name: 'Custom Code Class',
        code: ' algo_2026 ',
      });
      expect(created.code).toBe('ALGO_2026');

      const uniqueError = new Prisma.PrismaClientKnownRequestError(
        'Unique constraint failed',
        { code: 'P2002', clientVersion: '6.4.1' },
      );
      prisma.class.create.mockRejectedValueOnce(uniqueError);

      await expect(
        service.createClass(2, { name: 'Dup Class', code: 'ALGO_2026' }),
      ).rejects.toThrow(ConflictException);
    });
  });

  describe('getTeacherClasses', () => {
    it('should return only classrooms owned by the requesting user', async () => {
      const now = new Date('2026-12-04T15:00:00Z');
      prisma.class.findMany.mockResolvedValue([
        {
          id: 10,
          name: 'My Class',
          description: null,
          code: 'ABCD1234',
          teacherId: 2,
          teacher: { id: 2, username: 'prof' },
          _count: { enrollments: 5, tasks: 3, invitations: 1 },
          createdAt: now,
          updatedAt: now,
        },
      ]);

      const result = await service.getTeacherClasses(2);

      expect(prisma.class.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { teacherId: 2 },
          orderBy: { createdAt: 'desc' },
        }),
      );
      expect(result).toEqual([
        {
          id: 10,
          name: 'My Class',
          description: null,
          code: 'ABCD1234',
          teacherId: 2,
          teacher: { id: 2, username: 'prof' },
          studentCount: 5,
          taskCount: 3,
          invitationCount: 1,
          createdAt: now,
          updatedAt: now,
        },
      ]);
    });
  });

  describe('getTeacherClassById', () => {
    it('should throw NotFoundException if classroom does not exist', async () => {
      prisma.class.findUnique.mockResolvedValue(null);

      await expect(service.getTeacherClassById(2, 999)).rejects.toThrow(
        NotFoundException,
      );
    });

    it('should throw ForbiddenException if classroom belongs to another user', async () => {
      prisma.class.findUnique.mockResolvedValue({
        id: 10,
        teacherId: 99,
        teacher: { id: 99, username: 'other' },
        _count: { enrollments: 0, tasks: 0, invitations: 0 },
        enrollments: [],
      });

      await expect(service.getTeacherClassById(2, 10)).rejects.toThrow(
        ForbiddenException,
      );
    });

    it('should return classroom details with enrolled students for owner', async () => {
      const now = new Date('2026-12-04T15:00:00Z');
      const enrolledAt = new Date('2026-12-04T15:10:00Z');
      prisma.class.findUnique.mockResolvedValue({
        id: 10,
        name: 'Algorithms',
        description: 'Learn DSA',
        code: 'ABCD1234',
        teacherId: 2,
        teacher: { id: 2, username: 'prof' },
        _count: { enrollments: 1, tasks: 2, invitations: 1 },
        enrollments: [
          {
            enrolledAt,
            student: {
              id: 20,
              username: 'code_cat',
              email: 'student@catabloc.com',
            },
          },
        ],
        createdAt: now,
        updatedAt: now,
      });

      const result = await service.getTeacherClassById(2, 10);

      expect(result).toEqual({
        id: 10,
        name: 'Algorithms',
        description: 'Learn DSA',
        code: 'ABCD1234',
        teacherId: 2,
        teacher: { id: 2, username: 'prof' },
        studentCount: 1,
        taskCount: 2,
        invitationCount: 1,
        createdAt: now,
        updatedAt: now,
        students: [
          {
            id: 20,
            username: 'code_cat',
            email: 'student@catabloc.com',
            enrolledAt,
          },
        ],
      });
    });
  });

  describe('updateClass', () => {
    it('should throw NotFoundException if classroom does not exist', async () => {
      prisma.class.findUnique.mockResolvedValue(null);

      await expect(
        service.updateClass(2, 999, { name: 'Updated' }),
      ).rejects.toThrow(NotFoundException);
      expect(prisma.class.update).not.toHaveBeenCalled();
    });

    it('should throw ForbiddenException if classroom does not belong to the user', async () => {
      prisma.class.findUnique.mockResolvedValue({ id: 10, teacherId: 99 });

      await expect(
        service.updateClass(2, 10, { name: 'Hijacked' }),
      ).rejects.toThrow(ForbiddenException);
      expect(prisma.class.update).not.toHaveBeenCalled();
    });

    it('should update name and clear description when owned by the user', async () => {
      const now = new Date('2026-12-04T15:00:00Z');
      prisma.class.findUnique.mockResolvedValue({ id: 10, teacherId: 2 });
      prisma.class.update.mockResolvedValue({
        id: 10,
        name: 'New Name',
        description: null,
        code: 'ABCD1234',
        teacherId: 2,
        teacher: { id: 2, username: 'prof' },
        _count: { enrollments: 0, tasks: 0, invitations: 0 },
        createdAt: now,
        updatedAt: now,
      });

      const result = await service.updateClass(2, 10, {
        name: '  New Name ',
        description: null,
      });

      expect(prisma.class.update).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { id: 10 },
          data: { name: 'New Name', description: null },
        }),
      );
      expect(result.name).toBe('New Name');
      expect(result.description).toBeNull();
    });
  });

  describe('deleteClass', () => {
    it('should throw NotFoundException if classroom does not exist', async () => {
      prisma.class.findUnique.mockResolvedValue(null);

      await expect(service.deleteClass(2, 999)).rejects.toThrow(
        NotFoundException,
      );
      expect(prisma.class.delete).not.toHaveBeenCalled();
    });

    it('should throw ForbiddenException if classroom does not belong to the user', async () => {
      prisma.class.findUnique.mockResolvedValue({ id: 10, teacherId: 99 });

      await expect(service.deleteClass(2, 10)).rejects.toThrow(
        ForbiddenException,
      );
      expect(prisma.class.delete).not.toHaveBeenCalled();
    });

    it('should delete classroom when owned by the user', async () => {
      prisma.class.findUnique.mockResolvedValue({ id: 10, teacherId: 2 });
      prisma.class.delete.mockResolvedValue({ id: 10 });

      const result = await service.deleteClass(2, 10);

      expect(prisma.class.delete).toHaveBeenCalledWith({ where: { id: 10 } });
      expect(result).toEqual({ deleted: true, id: 10 });
    });
  });
});
