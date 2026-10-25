import { Test, TestingModule } from '@nestjs/testing';
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { LevelsService } from './levels.service.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { Difficulty, Direction, LevelStatus, Role } from '@prisma/client';
import { ForbiddenException, NotFoundException } from '@nestjs/common';

describe('LevelsService', () => {
  let service: LevelsService;
  let prisma: {
    chapter: {
      findMany: ReturnType<typeof vi.fn>;
      findUnique: ReturnType<typeof vi.fn>;
      findFirst: ReturnType<typeof vi.fn>;
    };
    level: {
      findUnique: ReturnType<typeof vi.fn>;
      findFirst: ReturnType<typeof vi.fn>;
      findMany: ReturnType<typeof vi.fn>;
      create: ReturnType<typeof vi.fn>;
      update: ReturnType<typeof vi.fn>;
      delete: ReturnType<typeof vi.fn>;
      count: ReturnType<typeof vi.fn>;
    };
    userLevelProgress: {
      findMany: ReturnType<typeof vi.fn>;
      findUnique: ReturnType<typeof vi.fn>;
      upsert: ReturnType<typeof vi.fn>;
    };
    levelSubmission: {
      create: ReturnType<typeof vi.fn>;
    };
    user: {
      update: ReturnType<typeof vi.fn>;
    };
  };

  beforeEach(async () => {
    prisma = {
      chapter: {
        findMany: vi.fn(),
        findUnique: vi.fn(),
        findFirst: vi.fn(),
      },
      level: {
        findUnique: vi.fn(),
        findFirst: vi.fn(),
        findMany: vi.fn(),
        create: vi.fn(),
        update: vi.fn(),
        delete: vi.fn(),
        count: vi.fn(),
      },
      userLevelProgress: {
        findMany: vi.fn(),
        findUnique: vi.fn(),
        upsert: vi.fn(),
      },
      levelSubmission: {
        create: vi.fn(),
      },
      user: {
        update: vi.fn(),
      },
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        LevelsService,
        { provide: PrismaService, useValue: prisma },
      ],
    }).compile();

    service = module.get<LevelsService>(LevelsService);
  });

  describe('getChapters', () => {
    it('should return chapters and default first level to UNLOCKED for guest', async () => {
      prisma.chapter.findMany.mockResolvedValue([
        {
          id: 1,
          title: 'Chapter 1',
          order: 1,
          levels: [
            { id: 101, title: 'Level 1', order: 1 },
            { id: 102, title: 'Level 2', order: 2 },
          ],
        },
      ]);

      const result = await service.getChapters();

      expect(result).toHaveLength(1);
      expect(result[0].levels[0].progress.status).toBe(LevelStatus.UNLOCKED);
      expect(result[0].levels[1].progress.status).toBe(LevelStatus.LOCKED);
    });

    it('should map user progress correctly when user is authenticated', async () => {
      prisma.chapter.findMany.mockResolvedValue([
        {
          id: 1,
          title: 'Chapter 1',
          order: 1,
          levels: [
            { id: 101, title: 'Level 1', order: 1 },
            { id: 102, title: 'Level 2', order: 2 },
          ],
        },
      ]);
      prisma.userLevelProgress.findMany.mockResolvedValue([
        {
          levelId: 101,
          status: LevelStatus.COMPLETED,
          stars: 3,
          bestBlockCount: 3,
          savedCode: [{ type: 'MOVE_FORWARD' }],
        },
      ]);

      const result = await service.getChapters(1);

      expect(result[0].levels[0].progress.status).toBe(LevelStatus.COMPLETED);
      expect(result[0].levels[0].progress.stars).toBe(3);
      // Level 2 should now be UNLOCKED because Level 1 is completed
      expect(result[0].levels[1].progress.status).toBe(LevelStatus.UNLOCKED);
    });
  });

  describe('getLevelById', () => {
    it('should throw NotFoundException if level does not exist', async () => {
      prisma.level.findUnique.mockResolvedValue(null);

      await expect(service.getLevelById(999)).rejects.toThrow(NotFoundException);
    });

    it('should return nextLevelId within the same chapter', async () => {
      prisma.level.findUnique.mockResolvedValue({
        id: 1,
        title: 'Level 1',
        chapterId: 10,
        order: 1,
        isOfficial: true,
        chapter: { id: 10, title: 'Chapter 1', order: 1 },
      });
      // Same chapter next level found
      prisma.level.findFirst.mockResolvedValue({ id: 2 });

      const result = await service.getLevelById(1);

      expect(result.id).toBe(1);
      expect(result.nextLevelId).toBe(2);
      expect(result.progress).toBeNull();
    });

    it('should resolve nextLevelId across chapters when at the end of a chapter', async () => {
      prisma.level.findUnique.mockResolvedValue({
        id: 5,
        title: 'Level 5 (Last of Ch 1)',
        chapterId: 10,
        order: 5,
        isOfficial: true,
        chapter: { id: 10, title: 'Chapter 1', order: 1 },
      });
      // 1. Same chapter next level query returns null (end of chapter)
      // 2. Next chapter first level query returns level 201
      prisma.level.findFirst
        .mockResolvedValueOnce(null)
        .mockResolvedValueOnce({ id: 201 });
      // Next chapter found
      prisma.chapter.findFirst.mockResolvedValue({ id: 20 });

      const result = await service.getLevelById(5);

      expect(result.id).toBe(5);
      expect(result.nextLevelId).toBe(201);
      expect(prisma.chapter.findFirst).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { isPublished: true, order: { gt: 1 } },
        }),
      );
    });

    it('should return null for nextLevelId at the end of the campaign', async () => {
      prisma.level.findUnique.mockResolvedValue({
        id: 50,
        title: 'Final Level of Final Chapter',
        chapterId: 30,
        order: 10,
        isOfficial: true,
        chapter: { id: 30, title: 'Chapter 3', order: 3 },
      });
      // 1. No more levels in same chapter
      prisma.level.findFirst.mockResolvedValueOnce(null);
      // 2. No more chapters
      prisma.chapter.findFirst.mockResolvedValue(null);

      const result = await service.getLevelById(50);

      expect(result.nextLevelId).toBeNull();
    });

    it('should return null for nextLevelId if level is unofficial or lacks a chapter', async () => {
      prisma.level.findUnique.mockResolvedValue({
        id: 99,
        title: 'Teacher Custom Level',
        chapterId: null,
        order: null,
        isOfficial: false,
        chapter: null,
      });

      const result = await service.getLevelById(99);

      expect(result.nextLevelId).toBeNull();
      expect(prisma.level.findFirst).not.toHaveBeenCalled();
    });

    it('should attach user progress when userId is provided', async () => {
      prisma.level.findUnique.mockResolvedValue({
        id: 1,
        title: 'Level 1',
        chapterId: 10,
        order: 1,
        isOfficial: true,
        chapter: { id: 10, title: 'Chapter 1', order: 1 },
      });
      prisma.level.findFirst.mockResolvedValue({ id: 2 });
      prisma.userLevelProgress.findUnique.mockResolvedValue({
        status: LevelStatus.COMPLETED,
        stars: 3,
        bestBlockCount: 4,
        savedCode: [{ type: 'MOVE_FORWARD' }],
      });

      const result = await service.getLevelById(1, 42);

      expect(result.nextLevelId).toBe(2);
      expect(result.progress).toEqual({
        status: LevelStatus.COMPLETED,
        stars: 3,
        bestBlockCount: 4,
        savedCode: [{ type: 'MOVE_FORWARD' }],
      });
    });
  });

  describe('createTeacherLevel', () => {
    it('should create level with generated slug', async () => {
      prisma.level.create.mockImplementation(({ data }) =>
        Promise.resolve({ id: 99, ...data }),
      );

      const result = await service.createTeacherLevel(42, {
        title: 'Custom Maze',
        difficulty: Difficulty.BEGINNER,
        gridWidth: 5,
        gridHeight: 5,
        startConfig: { x: 0, y: 0, direction: Direction.EAST },
        goalConfig: { x: 2, y: 0 },
        mapLayout: { obstacles: [] },
        allowedBlocks: ['MOVE_FORWARD'],
      });

      expect(result.creatorId).toBe(42);
      expect(result.isOfficial).toBe(false);
      expect(result.slug).toContain('custom-maze');
    });
  });

  describe('updateTeacherLevel and deleteTeacherLevel', () => {
    it('should throw NotFoundException if level does not exist', async () => {
      prisma.level.findUnique.mockResolvedValue(null);

      await expect(
        service.updateTeacherLevel(42, 999, { title: 'New' }, Role.TEACHER),
      ).rejects.toThrow(NotFoundException);
    });

    it('should throw ForbiddenException if teacher does not own the level', async () => {
      prisma.level.findUnique.mockResolvedValue({ id: 10, creatorId: 99 });

      await expect(
        service.updateTeacherLevel(42, 10, { title: 'New' }, Role.TEACHER),
      ).rejects.toThrow(ForbiddenException);

      await expect(
        service.deleteTeacherLevel(42, 10, Role.TEACHER),
      ).rejects.toThrow(ForbiddenException);
    });

    it('should allow Admin to update or delete any teacher level', async () => {
      prisma.level.findUnique.mockResolvedValue({ id: 10, creatorId: 99 });
      prisma.level.update.mockResolvedValue({ id: 10, title: 'Updated By Admin' });
      prisma.level.delete.mockResolvedValue({ id: 10 });

      const updateResult = await service.updateTeacherLevel(
        42,
        10,
        { title: 'Updated By Admin' },
        Role.ADMIN,
      );
      expect(updateResult.title).toBe('Updated By Admin');

      const deleteResult = await service.deleteTeacherLevel(42, 10, Role.ADMIN);
      expect(deleteResult.message).toContain('deleted successfully');
    });
  });

  describe('submitSolution', () => {
    const mockLevel = {
      id: 5,
      chapterId: 1,
      order: 1,
      isOfficial: true,
      gridWidth: 5,
      gridHeight: 5,
      startConfig: { x: 0, y: 0, direction: Direction.EAST },
      goalConfig: { x: 2, y: 0 },
      mapLayout: { obstacles: [] },
      targetBlocks: 2,
      maxBlocks: 5,
      rewardXp: 100,
    };

    it('should handle saveOnly without running simulation', async () => {
      prisma.level.findUnique.mockResolvedValue(mockLevel);
      prisma.userLevelProgress.upsert.mockResolvedValue({});

      const result = await service.submitSolution(1, 5, {
        code: [{ type: 'MOVE_FORWARD' }],
        blockCount: 1,
        saveOnly: true,
      });

      expect(result).toEqual({ saved: true });
      expect(prisma.levelSubmission.create).not.toHaveBeenCalled();
    });

    it('should award 3 stars, XP, and unlock next level on success within target blocks', async () => {
      prisma.level.findUnique.mockResolvedValue(mockLevel);
      prisma.userLevelProgress.findUnique.mockResolvedValue(null); // first time
      prisma.user.update.mockResolvedValue({});
      prisma.userLevelProgress.upsert.mockResolvedValue({});
      prisma.levelSubmission.create.mockResolvedValue({});
      prisma.level.findFirst.mockResolvedValue({ id: 6, order: 2 }); // next level

      const result = await service.submitSolution(1, 5, {
        code: [{ type: 'MOVE_FORWARD' }, { type: 'MOVE_FORWARD' }],
        blockCount: 2,
      });

      expect(result.isSuccess).toBe(true);
      expect(result.stars).toBe(3);
      expect(result.xpAwarded).toBe(100);
      expect(result.nextLevelId).toBe(6);
      expect(prisma.user.update).toHaveBeenCalledWith({
        where: { id: 1 },
        data: { xp: { increment: 100 } },
      });
      // Should unlock next level
      expect(prisma.userLevelProgress.upsert).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { userId_levelId: { userId: 1, levelId: 6 } },
          create: expect.objectContaining({ status: LevelStatus.UNLOCKED }),
        }),
      );
    });

    it('should unlock next chapter level when completing the last level of a chapter', async () => {
      const lastLevelOfChapter = {
        ...mockLevel,
        chapter: { order: 1 },
      };
      prisma.level.findUnique.mockResolvedValue(lastLevelOfChapter);
      prisma.userLevelProgress.findUnique.mockResolvedValue(null);
      prisma.user.update.mockResolvedValue({});
      prisma.userLevelProgress.upsert.mockResolvedValue({});
      prisma.levelSubmission.create.mockResolvedValue({});

      // 1. Same chapter has no further levels
      // 2. Next chapter has level 101
      prisma.level.findFirst
        .mockResolvedValueOnce(null)
        .mockResolvedValueOnce({ id: 101, order: 1 });
      // Next chapter found
      prisma.chapter.findFirst.mockResolvedValue({ id: 2 });

      const result = await service.submitSolution(1, 5, {
        code: [{ type: 'MOVE_FORWARD' }, { type: 'MOVE_FORWARD' }],
        blockCount: 2,
      });

      expect(result.isSuccess).toBe(true);
      expect(result.nextLevelId).toBe(101);
      expect(prisma.userLevelProgress.upsert).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { userId_levelId: { userId: 1, levelId: 101 } },
          create: expect.objectContaining({ status: LevelStatus.UNLOCKED }),
        }),
      );
    });

    it('should report failure trace when simulation fails to reach goal', async () => {
      prisma.level.findUnique.mockResolvedValue(mockLevel);
      prisma.levelSubmission.create.mockResolvedValue({});
      prisma.userLevelProgress.upsert.mockResolvedValue({});

      const result = await service.submitSolution(1, 5, {
        code: [{ type: 'MOVE_FORWARD' }], // only 1 step, goal is at x=2
        blockCount: 1,
      });

      expect(result.isSuccess).toBe(false);
      expect(result.stars).toBe(0);
      expect(result.xpAwarded).toBe(0);
      expect(result.errorReason).toContain('Execution finished without reaching goal');
      expect(prisma.levelSubmission.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({ isSuccess: false }),
        }),
      );
    });
  });
});
