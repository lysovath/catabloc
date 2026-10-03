import { Test, TestingModule } from '@nestjs/testing';
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { LevelsService } from './levels.service.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { Difficulty, Direction, LevelStatus, Role } from '@prisma/client';
import { ForbiddenException, NotFoundException } from '@nestjs/common';

describe('LevelsService', () => {
  let service: LevelsService;
  let prisma: {
    chapter: { findMany: ReturnType<typeof vi.fn> };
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
