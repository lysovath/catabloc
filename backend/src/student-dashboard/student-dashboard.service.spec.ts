import { Test, TestingModule } from '@nestjs/testing';
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { StudentDashboardService } from './student-dashboard.service.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { Difficulty, LevelStatus } from '@prisma/client';
import { ForbiddenException, NotFoundException } from '@nestjs/common';
import { TaskStatus, TaskStatusFilter } from './dto/index.js';

describe('StudentDashboardService', () => {
  let service: StudentDashboardService;
  let prisma: {
    classEnrollment: {
      findMany: ReturnType<typeof vi.fn>;
      findUnique: ReturnType<typeof vi.fn>;
    };
    class: {
      findUnique: ReturnType<typeof vi.fn>;
    };
    task: {
      findMany: ReturnType<typeof vi.fn>;
      findUnique: ReturnType<typeof vi.fn>;
    };
    userLevelProgress: {
      findMany: ReturnType<typeof vi.fn>;
    };
  };

  beforeEach(async () => {
    prisma = {
      classEnrollment: {
        findMany: vi.fn(),
        findUnique: vi.fn(),
      },
      class: {
        findUnique: vi.fn(),
      },
      task: {
        findMany: vi.fn(),
        findUnique: vi.fn(),
      },
      userLevelProgress: {
        findMany: vi.fn(),
      },
    };

    service = new StudentDashboardService(prisma as any);
  });

  describe('getDashboard', () => {
    it('should return empty lists when student is not enrolled in any class', async () => {
      prisma.classEnrollment.findMany.mockResolvedValue([]);

      const result = await service.getDashboard(1);

      expect(result).toEqual({
        enrolledClasses: [],
        upcomingTasks: [],
      });
      expect(prisma.userLevelProgress.findMany).not.toHaveBeenCalled();
    });

    it('should calculate class progress and collect upcoming tasks', async () => {
      const futureDate1 = new Date(Date.now() + 86400000 * 2); // 2 days ahead
      const futureDate2 = new Date(Date.now() + 86400000 * 5); // 5 days ahead
      const pastDate = new Date(Date.now() - 86400000); // 1 day ago

      prisma.classEnrollment.findMany.mockResolvedValue([
        {
          id: 1,
          studentId: 10,
          classId: 100,
          class: {
            id: 100,
            name: 'CS101',
            description: 'Intro to CS',
            teacher: { id: 2, username: 'teacher1' },
            tasks: [
              {
                id: 1,
                title: 'Completed Task',
                description: 'Done',
                classId: 100,
                weekNumber: 1,
                dueDate: futureDate2,
                isAssigned: true,
                taskLevels: [{ levelId: 101 }, { levelId: 102 }],
              },
              {
                id: 2,
                title: 'Upcoming Task 1',
                description: 'In progress',
                classId: 100,
                weekNumber: 2,
                dueDate: futureDate1,
                isAssigned: true,
                taskLevels: [{ levelId: 103 }, { levelId: 104 }],
              },
              {
                id: 3,
                title: 'Overdue Task',
                description: 'Late',
                classId: 100,
                weekNumber: 3,
                dueDate: pastDate,
                isAssigned: true,
                taskLevels: [{ levelId: 105 }],
              },
            ],
          },
        },
      ]);

      // Student completed level 101, 102, and 103
      prisma.userLevelProgress.findMany.mockResolvedValue([
        { levelId: 101, status: LevelStatus.COMPLETED },
        { levelId: 102, status: LevelStatus.COMPLETED },
        { levelId: 103, status: LevelStatus.COMPLETED },
      ]);

      const result = await service.getDashboard(10);

      expect(result.enrolledClasses).toHaveLength(1);
      expect(result.enrolledClasses[0]).toEqual({
        id: 100,
        name: 'CS101',
        description: 'Intro to CS',
        teacher: { id: 2, username: 'teacher1' },
        totalTasksAssigned: 3,
        totalTasksCompleted: 1, // Only Task 1 has 100% of levels completed
        completionPercentage: 33, // 1 / 3 = 33%
      });

      // Upcoming tasks should only include incomplete tasks with future dueDate (Task 2)
      expect(result.upcomingTasks).toHaveLength(1);
      expect(result.upcomingTasks[0].id).toBe(2);
      expect(result.upcomingTasks[0].status).toBe(TaskStatus.IN_PROGRESS);
      expect(result.upcomingTasks[0].totalLevels).toBe(2);
      expect(result.upcomingTasks[0].completedLevels).toBe(1);
      expect(result.upcomingTasks[0].completionPercentage).toBe(50);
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
      prisma.class.findUnique.mockResolvedValue({
        id: 100,
        name: 'Algorithms',
        teacher: { id: 2, username: 'prof' },
        tasks: [],
      });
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

  describe('getClassTasks', () => {
    it('should throw NotFoundException if class is not found', async () => {
      prisma.class.findUnique.mockResolvedValue(null);

      await expect(service.getClassTasks(10, 999)).rejects.toThrow(
        NotFoundException,
      );
    });

    it('should throw ForbiddenException if student is not enrolled', async () => {
      prisma.class.findUnique.mockResolvedValue({ id: 100 });
      prisma.classEnrollment.findUnique.mockResolvedValue(null);

      await expect(service.getClassTasks(10, 100)).rejects.toThrow(
        ForbiddenException,
      );
    });

    it('should return tasks with status and allow filtering by status', async () => {
      prisma.class.findUnique.mockResolvedValue({ id: 100 });
      prisma.classEnrollment.findUnique.mockResolvedValue({ id: 1 });

      const futureDate = new Date(Date.now() + 86400000);
      const pastDate = new Date(Date.now() - 86400000);

      const tasks = [
        {
          id: 1,
          title: 'Task 1',
          description: null,
          classId: 100,
          weekNumber: 1,
          dueDate: futureDate,
          isAssigned: true,
          assignedAt: new Date(),
          taskLevels: [{ levelId: 1 }],
        },
        {
          id: 2,
          title: 'Task 2',
          description: null,
          classId: 100,
          weekNumber: 2,
          dueDate: pastDate,
          isAssigned: true,
          assignedAt: new Date(),
          taskLevels: [{ levelId: 2 }],
        },
      ];

      prisma.task.findMany.mockResolvedValue(tasks);
      // Student completed level 1, but not level 2
      prisma.userLevelProgress.findMany.mockResolvedValue([
        { levelId: 1, status: LevelStatus.COMPLETED },
      ]);

      // Query ALL
      const allTasks = await service.getClassTasks(10, 100);
      expect(allTasks).toHaveLength(2);
      expect(allTasks[0].status).toBe(TaskStatus.COMPLETED);
      expect(allTasks[1].status).toBe(TaskStatus.OVERDUE);

      // Query Filter COMPLETED
      const completedTasks = await service.getClassTasks(10, 100, {
        status: TaskStatusFilter.COMPLETED,
      });
      expect(completedTasks).toHaveLength(1);
      expect(completedTasks[0].id).toBe(1);

      // Query Filter OVERDUE
      const overdueTasks = await service.getClassTasks(10, 100, {
        status: TaskStatusFilter.OVERDUE,
      });
      expect(overdueTasks).toHaveLength(1);
      expect(overdueTasks[0].id).toBe(2);

      // Query Filter NOT_STARTED
      const notStartedTasks = await service.getClassTasks(10, 100, {
        status: TaskStatusFilter.NOT_STARTED,
      });
      expect(notStartedTasks).toHaveLength(0);
    });
  });

  describe('getTaskDetails', () => {
    it('should throw NotFoundException if task does not exist or is not assigned', async () => {
      prisma.task.findUnique.mockResolvedValue(null);

      await expect(service.getTaskDetails(10, 999)).rejects.toThrow(
        NotFoundException,
      );

      prisma.task.findUnique.mockResolvedValue({
        id: 1,
        isAssigned: false,
      });

      await expect(service.getTaskDetails(10, 1)).rejects.toThrow(
        NotFoundException,
      );
    });

    it('should throw ForbiddenException if student is not enrolled in the class', async () => {
      prisma.task.findUnique.mockResolvedValue({
        id: 1,
        isAssigned: true,
        classId: 100,
        class: { id: 100, name: 'CS' },
        taskLevels: [],
      });
      prisma.classEnrollment.findUnique.mockResolvedValue(null);

      await expect(service.getTaskDetails(10, 1)).rejects.toThrow(
        ForbiddenException,
      );
    });

    it('should return task details with level breakdown and student level progress', async () => {
      const dueDate = new Date(Date.now() + 86400000);
      prisma.task.findUnique.mockResolvedValue({
        id: 1,
        title: 'Task Alpha',
        description: 'First assignment',
        classId: 100,
        class: { id: 100, name: 'Intro CS' },
        weekNumber: 1,
        dueDate,
        isAssigned: true,
        assignedAt: new Date(),
        taskLevels: [
          {
            id: 11,
            taskId: 1,
            levelId: 50,
            order: 0,
            level: {
              id: 50,
              title: 'Maze Runner',
              slug: 'maze-runner',
              difficulty: Difficulty.BEGINNER,
              rewardXp: 50,
            },
          },
          {
            id: 12,
            taskId: 1,
            levelId: 51,
            order: 1,
            level: {
              id: 51,
              title: 'Collect Gems',
              slug: 'collect-gems',
              difficulty: Difficulty.BEGINNER,
              rewardXp: 60,
            },
          },
        ],
      });

      prisma.classEnrollment.findUnique.mockResolvedValue({ id: 9 });

      // Student has progress on level 50, but not on level 51
      prisma.userLevelProgress.findMany.mockResolvedValue([
        {
          levelId: 50,
          status: LevelStatus.COMPLETED,
          stars: 3,
          bestBlockCount: 12,
          completedAt: new Date('2026-11-15T10:00:00Z'),
        },
      ]);

      const result = await service.getTaskDetails(10, 1);

      expect(result.id).toBe(1);
      expect(result.className).toBe('Intro CS');
      expect(result.totalLevels).toBe(2);
      expect(result.completedLevels).toBe(1);
      expect(result.completionPercentage).toBe(50);
      expect(result.status).toBe(TaskStatus.IN_PROGRESS);

      expect(result.levels).toHaveLength(2);
      expect(result.levels[0].levelId).toBe(50);
      expect(result.levels[0].title).toBe('Maze Runner');
      expect(result.levels[0].studentProgress).toEqual({
        status: LevelStatus.COMPLETED,
        stars: 3,
        bestBlockCount: 12,
        completedAt: new Date('2026-11-15T10:00:00Z'),
      });
      expect(result.levels[1].levelId).toBe(51);
      expect(result.levels[1].title).toBe('Collect Gems');
      expect(result.levels[1].studentProgress).toBeNull();
    });
  });
});
