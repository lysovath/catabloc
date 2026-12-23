import { describe, it, expect, beforeEach, vi } from 'vitest';
import { TasksService } from './tasks.service.js';
import { Difficulty, LevelStatus, Role } from '@prisma/client';
import {
  BadRequestException,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';
import { TaskStatus, TaskStatusFilter } from './dto/index.js';

describe('TasksService', () => {
  let service: TasksService;
  let prisma: {
    class: {
      findUnique: ReturnType<typeof vi.fn>;
    };
    classEnrollment: {
      findMany: ReturnType<typeof vi.fn>;
      findUnique: ReturnType<typeof vi.fn>;
    };
    level: {
      findMany: ReturnType<typeof vi.fn>;
    };
    task: {
      findMany: ReturnType<typeof vi.fn>;
      findUnique: ReturnType<typeof vi.fn>;
      create: ReturnType<typeof vi.fn>;
      update: ReturnType<typeof vi.fn>;
      delete: ReturnType<typeof vi.fn>;
    };
    taskLevel: {
      deleteMany: ReturnType<typeof vi.fn>;
      createMany: ReturnType<typeof vi.fn>;
    };
    userLevelProgress: {
      findMany: ReturnType<typeof vi.fn>;
    };
    $transaction: ReturnType<typeof vi.fn>;
  };

  beforeEach(() => {
    prisma = {
      class: {
        findUnique: vi.fn(),
      },
      classEnrollment: {
        findMany: vi.fn(),
        findUnique: vi.fn(),
      },
      level: {
        findMany: vi.fn(),
      },
      task: {
        findMany: vi.fn(),
        findUnique: vi.fn(),
        create: vi.fn(),
        update: vi.fn(),
        delete: vi.fn(),
      },
      taskLevel: {
        deleteMany: vi.fn(),
        createMany: vi.fn(),
      },
      userLevelProgress: {
        findMany: vi.fn(),
      },
      $transaction: vi.fn(async (cb: (tx: typeof prisma) => unknown) =>
        cb(prisma),
      ),
    };

    service = new TasksService(prisma as any);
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

  describe('getUpcomingTasks', () => {
    it('should return upcoming incomplete tasks with future deadlines', async () => {
      const futureDate1 = new Date(Date.now() + 86400000 * 2);
      const futureDate2 = new Date(Date.now() + 86400000 * 4);
      const pastDate = new Date(Date.now() - 86400000);

      prisma.classEnrollment.findMany.mockResolvedValue([
        {
          class: {
            id: 10,
            name: 'Class 1',
            tasks: [
              {
                id: 1,
                title: 'Task Due Soon',
                description: null,
                classId: 10,
                weekNumber: 1,
                dueDate: futureDate1,
                isAssigned: true,
                taskLevels: [{ levelId: 101 }],
              },
              {
                id: 2,
                title: 'Task Overdue',
                description: null,
                classId: 10,
                weekNumber: 2,
                dueDate: pastDate,
                isAssigned: true,
                taskLevels: [{ levelId: 102 }],
              },
              {
                id: 3,
                title: 'Task Completed Ahead',
                description: null,
                classId: 10,
                weekNumber: 3,
                dueDate: futureDate2,
                isAssigned: true,
                taskLevels: [{ levelId: 103 }],
              },
            ],
          },
        },
      ]);

      // Level 103 completed
      prisma.userLevelProgress.findMany.mockResolvedValue([
        { levelId: 103, status: LevelStatus.COMPLETED },
      ]);

      const result = await service.getUpcomingTasks(5);

      expect(result).toHaveLength(1);
      expect(result[0].id).toBe(1);
      expect(result[0].title).toBe('Task Due Soon');
      expect(result[0].status).toBe(TaskStatus.NOT_STARTED);
    });
  });

  const makeTeacherTaskRecord = (overrides: Record<string, any> = {}) => {
    const now = new Date('2026-12-21T03:00:00.000Z');
    return {
      id: 12,
      title: 'Week 2: Loops',
      description: 'Complete loop puzzles',
      classId: 100,
      class: { id: 100, name: 'Algorithms', teacherId: 2 },
      weekNumber: 2,
      dueDate: new Date(Date.now() + 86400000 * 7),
      isAssigned: true,
      assignedAt: now,
      createdAt: now,
      updatedAt: now,
      taskLevels: [
        {
          id: 1,
          taskId: 12,
          levelId: 10,
          order: 0,
          level: {
            id: 10,
            title: 'Official Loop',
            slug: 'official-loop',
            difficulty: Difficulty.BEGINNER,
            rewardXp: 50,
            isOfficial: true,
            isPublished: true,
          },
        },
        {
          id: 2,
          taskId: 12,
          levelId: 20,
          order: 5,
          level: {
            id: 20,
            title: 'Custom Draft',
            slug: 'custom-draft',
            difficulty: Difficulty.INTERMEDIATE,
            rewardXp: 80,
            isOfficial: false,
            isPublished: false,
          },
        },
      ],
      ...overrides,
    };
  };

  describe('createTask', () => {
    it('should create an assigned task by default with official published and own levels', async () => {
      const futureIso = new Date(Date.now() + 86400000 * 7).toISOString();
      prisma.class.findUnique.mockResolvedValue({ id: 100, teacherId: 2 });
      prisma.level.findMany.mockResolvedValue([
        { id: 10, isOfficial: true, isPublished: true, creatorId: null },
        { id: 20, isOfficial: false, isPublished: false, creatorId: 2 },
      ]);
      prisma.task.create.mockResolvedValue(makeTeacherTaskRecord());

      const result = await service.createTask(2, Role.TEACHER, 100, {
        title: '  Week 2: Loops  ',
        description: '  Complete loop puzzles  ',
        weekNumber: 2,
        dueDate: futureIso,
        levels: [{ levelId: 10 }, { levelId: 20, order: 5 }],
      });

      const createArg = prisma.task.create.mock.calls[0][0];
      expect(createArg.data.title).toBe('Week 2: Loops');
      expect(createArg.data.description).toBe('Complete loop puzzles');
      expect(createArg.data.isAssigned).toBe(true);
      expect(createArg.data.assignedAt).toBeInstanceOf(Date);
      expect(createArg.data.taskLevels).toEqual({
        create: [
          { levelId: 10, order: 0 },
          { levelId: 20, order: 5 },
        ],
      });
      expect(result.className).toBe('Algorithms');
      expect(result.totalLevels).toBe(2);
      expect(result.levels[1]).toMatchObject({
        levelId: 20,
        order: 5,
        isOfficial: false,
        isPublished: false,
      });
    });

    it('should create a draft task with assignedAt null and no levels', async () => {
      prisma.class.findUnique.mockResolvedValue({ id: 100, teacherId: 2 });
      prisma.task.create.mockResolvedValue(
        makeTeacherTaskRecord({
          isAssigned: false,
          assignedAt: null,
          description: null,
          weekNumber: null,
          dueDate: null,
          taskLevels: [],
        }),
      );

      const result = await service.createTask(2, Role.TEACHER, 100, {
        title: 'Draft Task',
        isAssigned: false,
      });

      const createArg = prisma.task.create.mock.calls[0][0];
      expect(createArg.data.isAssigned).toBe(false);
      expect(createArg.data.assignedAt).toBeNull();
      expect(createArg.data.taskLevels).toBeUndefined();
      expect(prisma.level.findMany).not.toHaveBeenCalled();
      expect(result.isAssigned).toBe(false);
      expect(result.assignedAt).toBeNull();
      expect(result.totalLevels).toBe(0);
    });

    it('should allow ADMIN to create a task in any class with any level', async () => {
      prisma.class.findUnique.mockResolvedValue({ id: 100, teacherId: 2 });
      prisma.level.findMany.mockResolvedValue([
        { id: 99, isOfficial: false, isPublished: false, creatorId: 77 },
      ]);
      prisma.task.create.mockResolvedValue(makeTeacherTaskRecord());

      await expect(
        service.createTask(1, Role.ADMIN, 100, {
          title: 'Admin Task',
          levels: [{ levelId: 99 }],
        }),
      ).resolves.toBeDefined();
    });

    it('should throw NotFoundException if class does not exist', async () => {
      prisma.class.findUnique.mockResolvedValue(null);

      await expect(
        service.createTask(2, Role.TEACHER, 999, { title: 'Test' }),
      ).rejects.toThrow(NotFoundException);
    });

    it('should throw ForbiddenException if teacher does not own class', async () => {
      prisma.class.findUnique.mockResolvedValue({ id: 100, teacherId: 99 });

      await expect(
        service.createTask(2, Role.TEACHER, 100, { title: 'Test' }),
      ).rejects.toThrow(ForbiddenException);
    });

    it('should throw BadRequestException for past or invalid dueDate', async () => {
      prisma.class.findUnique.mockResolvedValue({ id: 100, teacherId: 2 });

      await expect(
        service.createTask(2, Role.TEACHER, 100, {
          title: 'Past Due',
          dueDate: new Date(Date.now() - 86400000).toISOString(),
        }),
      ).rejects.toThrow(BadRequestException);

      await expect(
        service.createTask(2, Role.TEACHER, 100, {
          title: 'Bad Date',
          dueDate: 'not-a-date',
        }),
      ).rejects.toThrow(BadRequestException);
    });

    it('should throw BadRequestException for duplicate levelIds', async () => {
      prisma.class.findUnique.mockResolvedValue({ id: 100, teacherId: 2 });

      await expect(
        service.createTask(2, Role.TEACHER, 100, {
          title: 'Dupes',
          levels: [{ levelId: 10 }, { levelId: 10, order: 1 }],
        }),
      ).rejects.toThrow(BadRequestException);
    });

    it('should throw NotFoundException if any referenced level does not exist', async () => {
      prisma.class.findUnique.mockResolvedValue({ id: 100, teacherId: 2 });
      prisma.level.findMany.mockResolvedValue([
        { id: 10, isOfficial: true, isPublished: true, creatorId: null },
      ]);

      await expect(
        service.createTask(2, Role.TEACHER, 100, {
          title: 'Missing Level',
          levels: [{ levelId: 10 }, { levelId: 999 }],
        }),
      ).rejects.toThrow(NotFoundException);
    });

    it('should throw ForbiddenException for another teacher level or unpublished official level', async () => {
      prisma.class.findUnique.mockResolvedValue({ id: 100, teacherId: 2 });
      prisma.level.findMany.mockResolvedValue([
        { id: 30, isOfficial: false, isPublished: true, creatorId: 88 },
      ]);

      await expect(
        service.createTask(2, Role.TEACHER, 100, {
          title: 'Forbidden Custom',
          levels: [{ levelId: 30 }],
        }),
      ).rejects.toThrow(ForbiddenException);

      prisma.level.findMany.mockResolvedValue([
        { id: 31, isOfficial: true, isPublished: false, creatorId: null },
      ]);

      await expect(
        service.createTask(2, Role.TEACHER, 100, {
          title: 'Forbidden Draft Official',
          levels: [{ levelId: 31 }],
        }),
      ).rejects.toThrow(ForbiddenException);
    });
  });

  describe('getTeacherClassTasks', () => {
    it('should return all tasks including drafts for owning teacher', async () => {
      prisma.class.findUnique.mockResolvedValue({ id: 100, teacherId: 2 });
      prisma.task.findMany.mockResolvedValue([
        makeTeacherTaskRecord({ id: 1, isAssigned: true }),
        makeTeacherTaskRecord({ id: 2, isAssigned: false, assignedAt: null }),
      ]);

      const result = await service.getTeacherClassTasks(2, Role.TEACHER, 100);

      expect(prisma.task.findMany).toHaveBeenCalledWith(
        expect.objectContaining({ where: { classId: 100 } }),
      );
      expect(result).toHaveLength(2);
      expect(result[1].isAssigned).toBe(false);
    });

    it('should reject non-owning teacher and allow ADMIN', async () => {
      prisma.class.findUnique.mockResolvedValue({ id: 100, teacherId: 99 });

      await expect(
        service.getTeacherClassTasks(2, Role.TEACHER, 100),
      ).rejects.toThrow(ForbiddenException);

      prisma.task.findMany.mockResolvedValue([]);
      await expect(
        service.getTeacherClassTasks(1, Role.ADMIN, 100),
      ).resolves.toEqual([]);
    });
  });

  describe('getTeacherTaskById', () => {
    it('should return draft or assigned task for owning teacher and ADMIN', async () => {
      prisma.task.findUnique.mockResolvedValue(
        makeTeacherTaskRecord({ isAssigned: false, assignedAt: null }),
      );

      const teacherResult = await service.getTeacherTaskById(
        2,
        Role.TEACHER,
        12,
      );
      expect(teacherResult.id).toBe(12);
      expect(teacherResult.isAssigned).toBe(false);

      const adminResult = await service.getTeacherTaskById(1, Role.ADMIN, 12);
      expect(adminResult.id).toBe(12);
    });

    it('should throw NotFoundException or ForbiddenException appropriately', async () => {
      prisma.task.findUnique.mockResolvedValue(null);
      await expect(
        service.getTeacherTaskById(2, Role.TEACHER, 999),
      ).rejects.toThrow(NotFoundException);

      prisma.task.findUnique.mockResolvedValue(
        makeTeacherTaskRecord({ class: { id: 100, name: 'CS', teacherId: 9 } }),
      );
      await expect(
        service.getTeacherTaskById(2, Role.TEACHER, 12),
      ).rejects.toThrow(ForbiddenException);
    });
  });

  describe('updateTask', () => {
    it('should update metadata, clear nullable fields, and toggle assignedAt on false -> true', async () => {
      prisma.task.findUnique.mockResolvedValue({
        id: 12,
        classId: 100,
        isAssigned: false,
        assignedAt: null,
        dueDate: null,
        class: { teacherId: 2 },
      });
      prisma.task.update.mockResolvedValue(makeTeacherTaskRecord());

      await service.updateTask(2, Role.TEACHER, 12, {
        title: '  Updated Title  ',
        description: null,
        weekNumber: null,
        dueDate: null,
        isAssigned: true,
      });

      expect(prisma.taskLevel.deleteMany).not.toHaveBeenCalled();
      const updateArg = prisma.task.update.mock.calls[0][0];
      expect(updateArg.data.title).toBe('Updated Title');
      expect(updateArg.data.description).toBeNull();
      expect(updateArg.data.weekNumber).toBeNull();
      expect(updateArg.data.dueDate).toBeNull();
      expect(updateArg.data.isAssigned).toBe(true);
      expect(updateArg.data.assignedAt).toBeInstanceOf(Date);
    });

    it('should clear assignedAt on true -> false and preserve it when unchanged', async () => {
      const existingAssignedAt = new Date('2026-12-01T10:00:00.000Z');
      prisma.task.findUnique.mockResolvedValue({
        id: 12,
        classId: 100,
        isAssigned: true,
        assignedAt: existingAssignedAt,
        dueDate: null,
        class: { teacherId: 2 },
      });
      prisma.task.update.mockResolvedValue(
        makeTeacherTaskRecord({ isAssigned: false, assignedAt: null }),
      );

      await service.updateTask(2, Role.TEACHER, 12, { isAssigned: false });
      expect(prisma.task.update.mock.calls[0][0].data.assignedAt).toBeNull();

      await service.updateTask(2, Role.TEACHER, 12, { isAssigned: true });
      expect(
        prisma.task.update.mock.calls[1][0].data.assignedAt,
      ).toBeUndefined();
    });

    it('should allow keeping an unchanged past dueDate while rejecting a new past dueDate', async () => {
      const pastDate = new Date(Date.now() - 86400000 * 2);
      prisma.task.findUnique.mockResolvedValue({
        id: 12,
        classId: 100,
        isAssigned: true,
        assignedAt: new Date(),
        dueDate: pastDate,
        class: { teacherId: 2 },
      });
      prisma.task.update.mockResolvedValue(
        makeTeacherTaskRecord({ dueDate: pastDate }),
      );

      await expect(
        service.updateTask(2, Role.TEACHER, 12, {
          dueDate: pastDate.toISOString(),
        }),
      ).resolves.toBeDefined();

      await expect(
        service.updateTask(2, Role.TEACHER, 12, {
          dueDate: new Date(Date.now() - 86400000).toISOString(),
        }),
      ).rejects.toThrow(BadRequestException);
    });

    it('should atomically replace levels in a transaction including empty array', async () => {
      prisma.task.findUnique.mockResolvedValue({
        id: 12,
        classId: 100,
        isAssigned: true,
        assignedAt: new Date(),
        dueDate: null,
        class: { teacherId: 2 },
      });
      prisma.level.findMany.mockResolvedValue([
        { id: 10, isOfficial: true, isPublished: true, creatorId: null },
      ]);
      prisma.task.update.mockResolvedValue(makeTeacherTaskRecord());

      await service.updateTask(2, Role.TEACHER, 12, {
        levels: [{ levelId: 10 }],
      });

      expect(prisma.$transaction).toHaveBeenCalledTimes(1);
      expect(prisma.taskLevel.deleteMany).toHaveBeenCalledWith({
        where: { taskId: 12 },
      });
      expect(prisma.taskLevel.createMany).toHaveBeenCalledWith({
        data: [{ taskId: 12, levelId: 10, order: 0 }],
      });

      prisma.taskLevel.createMany.mockClear();
      await service.updateTask(2, Role.TEACHER, 12, { levels: [] });
      expect(prisma.taskLevel.deleteMany).toHaveBeenCalledTimes(2);
      expect(prisma.taskLevel.createMany).not.toHaveBeenCalled();
    });

    it('should throw NotFoundException or ForbiddenException for invalid access', async () => {
      prisma.task.findUnique.mockResolvedValue(null);
      await expect(
        service.updateTask(2, Role.TEACHER, 999, { title: 'X' }),
      ).rejects.toThrow(NotFoundException);

      prisma.task.findUnique.mockResolvedValue({
        id: 12,
        classId: 100,
        isAssigned: true,
        assignedAt: new Date(),
        dueDate: null,
        class: { teacherId: 99 },
      });
      await expect(
        service.updateTask(2, Role.TEACHER, 12, { title: 'X' }),
      ).rejects.toThrow(ForbiddenException);
    });
  });

  describe('deleteTask', () => {
    it('should delete a task and return confirmation payload', async () => {
      prisma.task.findUnique.mockResolvedValue({
        id: 12,
        class: { teacherId: 2 },
      });
      prisma.task.delete.mockResolvedValue({ id: 12 });

      const result = await service.deleteTask(2, Role.TEACHER, 12);

      expect(prisma.task.delete).toHaveBeenCalledWith({ where: { id: 12 } });
      expect(result).toEqual({ deleted: true, id: 12 });
    });

    it('should allow ADMIN to delete any task and reject non-owning teacher', async () => {
      prisma.task.findUnique.mockResolvedValue(null);
      await expect(service.deleteTask(2, Role.TEACHER, 999)).rejects.toThrow(
        NotFoundException,
      );

      prisma.task.findUnique.mockResolvedValue({
        id: 12,
        class: { teacherId: 99 },
      });
      await expect(service.deleteTask(2, Role.TEACHER, 12)).rejects.toThrow(
        ForbiddenException,
      );

      prisma.task.delete.mockResolvedValue({ id: 12 });
      await expect(service.deleteTask(1, Role.ADMIN, 12)).resolves.toEqual({
        deleted: true,
        id: 12,
      });
    });
  });
});
