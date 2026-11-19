import { describe, it, expect, beforeEach, vi } from 'vitest';
import { ClassesService } from './classes.service.js';
import { LevelStatus } from '@prisma/client';
import { ForbiddenException, NotFoundException } from '@nestjs/common';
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
});
