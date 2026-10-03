import {
  Injectable,
  NotFoundException,
  ForbiddenException,
} from '@nestjs/common';
import { Prisma, LevelStatus, Role } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service.js';
import { CreateLevelDto, UpdateLevelDto, SubmitLevelDto } from './dto/index.js';
import { SimulationEngine } from './engine/simulation.engine.js';
import {
  GoalConfig,
  MapLayout,
  SimulationResult,
  StartConfig,
} from './engine/simulation.types.js';

@Injectable()
export class LevelsService {
  constructor(private prisma: PrismaService) {}

  /**
   * Returns all chapters with their levels.
   * If userId is provided, attaches progress (stars, status, bestBlockCount, savedCode)
   * and marks the first level of chapter 1 as UNLOCKED if no progress exists.
   */
  async getChapters(userId?: number) {
    const chapters = await this.prisma.chapter.findMany({
      orderBy: { order: 'asc' },
      include: {
        levels: {
          where: { isPublished: true },
          orderBy: { order: 'asc' },
          select: {
            id: true,
            title: true,
            description: true,
            order: true,
            difficulty: true,
            rewardXp: true,
            targetBlocks: true,
            maxBlocks: true,
            gridWidth: true,
            gridHeight: true,
          },
        },
      },
    });

    if (!userId) {
      return chapters.map((chapter) => ({
        ...chapter,
        levels: chapter.levels.map((lvl, idx) => ({
          ...lvl,
          progress: {
            status: idx === 0 && chapter.order === 1 ? LevelStatus.UNLOCKED : LevelStatus.LOCKED,
            stars: 0,
            bestBlockCount: null,
            savedCode: null,
          },
        })),
      }));
    }

    const userProgress = await this.prisma.userLevelProgress.findMany({
      where: { userId },
    });
    const progressMap = new Map(userProgress.map((p) => [p.levelId, p]));

    return chapters.map((chapter) => {
      let previousCompleted = chapter.order === 1; // first chapter unlocked by default

      const mappedLevels = chapter.levels.map((lvl) => {
        const prog = progressMap.get(lvl.id);
        let status: LevelStatus;

        if (prog) {
          status = prog.status;
          previousCompleted = prog.status === LevelStatus.COMPLETED;
        } else {
          // Unlocked if previous level was completed or this is the first level of chapter 1
          status = previousCompleted ? LevelStatus.UNLOCKED : LevelStatus.LOCKED;
          previousCompleted = false;
        }

        return {
          ...lvl,
          progress: {
            status,
            stars: prog?.stars || 0,
            bestBlockCount: prog?.bestBlockCount || null,
            savedCode: prog?.savedCode || null,
          },
        };
      });

      return {
        ...chapter,
        levels: mappedLevels,
      };
    });
  }

  /**
   * Get single level with full game configurations and optional user progress
   */
  async getLevelById(levelId: number, userId?: number) {
    const level = await this.prisma.level.findUnique({
      where: { id: levelId },
      include: {
        creator: {
          select: { id: true, username: true },
        },
        chapter: {
          select: { id: true, title: true, slug: true, order: true },
        },
      },
    });

    if (!level) {
      throw new NotFoundException(`Level with ID ${levelId} not found`);
    }

    let progress: {
      status: LevelStatus;
      stars: number;
      bestBlockCount: number | null;
      savedCode: any;
    } | null = null;

    if (userId) {
      const userProg = await this.prisma.userLevelProgress.findUnique({
        where: {
          userId_levelId: { userId, levelId },
        },
      });

      if (userProg) {
        progress = {
          status: userProg.status,
          stars: userProg.stars,
          bestBlockCount: userProg.bestBlockCount,
          savedCode: userProg.savedCode,
        };
      } else {
        progress = {
          status: LevelStatus.UNLOCKED,
          stars: 0,
          bestBlockCount: null,
          savedCode: null,
        };
      }
    }

    return {
      ...level,
      progress,
    };
  }

  /**
   * Teacher creates a custom level
   */
  async createTeacherLevel(creatorId: number, dto: CreateLevelDto) {
    const baseSlug =
      dto.slug ||
      dto.title
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/(^-|-$)+/g, '');
    const slug = `${baseSlug}-${Date.now().toString(36)}`;

    return this.prisma.level.create({
      data: {
        title: dto.title,
        slug,
        description: dto.description,
        chapterId: dto.chapterId,
        order: dto.order || 1,
        difficulty: dto.difficulty,
        creatorId,
        isOfficial: false,
        gridWidth: dto.gridWidth,
        gridHeight: dto.gridHeight,
        startConfig: dto.startConfig as unknown as Prisma.InputJsonValue,
        goalConfig: dto.goalConfig as unknown as Prisma.InputJsonValue,
        mapLayout: dto.mapLayout as unknown as Prisma.InputJsonValue,
        allowedBlocks: dto.allowedBlocks,
        maxBlocks: dto.maxBlocks,
        targetBlocks: dto.targetBlocks,
        rewardXp: dto.rewardXp ?? 50,
        isPublished: dto.isPublished ?? true,
      },
      include: {
        creator: {
          select: { id: true, username: true },
        },
      },
    });
  }

  /**
   * Get all levels created by a teacher
   */
  async getTeacherLevels(teacherId: number) {
    return this.prisma.level.findMany({
      where: { creatorId: teacherId },
      orderBy: { createdAt: 'desc' },
      include: {
        _count: {
          select: { submissions: true, progress: true },
        },
      },
    });
  }

  /**
   * Browse community / teacher created levels
   */
  async getCommunityLevels(page = 1, limit = 20) {
    const skip = (page - 1) * limit;
    const [levels, total] = await Promise.all([
      this.prisma.level.findMany({
        where: { isOfficial: false, isPublished: true },
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: {
          creator: {
            select: { id: true, username: true },
          },
          _count: {
            select: { submissions: true },
          },
        },
      }),
      this.prisma.level.count({
        where: { isOfficial: false, isPublished: true },
      }),
    ]);

    return {
      data: levels,
      pagination: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  /**
   * Update teacher level
   */
  async updateTeacherLevel(
    creatorId: number,
    levelId: number,
    dto: UpdateLevelDto,
    userRole: Role,
  ) {
    const level = await this.prisma.level.findUnique({
      where: { id: levelId },
    });

    if (!level) {
      throw new NotFoundException(`Level with ID ${levelId} not found`);
    }

    if (level.creatorId !== creatorId && userRole !== Role.ADMIN) {
      throw new ForbiddenException('You can only edit levels that you created');
    }

    const data: Prisma.LevelUpdateInput = {
      ...(dto.title && { title: dto.title }),
      ...(dto.description !== undefined && { description: dto.description }),
      ...(dto.chapterId !== undefined && {
        chapter: dto.chapterId ? { connect: { id: dto.chapterId } } : { disconnect: true },
      }),
      ...(dto.order !== undefined && { order: dto.order }),
      ...(dto.difficulty && { difficulty: dto.difficulty }),
      ...(dto.gridWidth !== undefined && { gridWidth: dto.gridWidth }),
      ...(dto.gridHeight !== undefined && { gridHeight: dto.gridHeight }),
      ...(dto.startConfig && {
        startConfig: dto.startConfig as unknown as Prisma.InputJsonValue,
      }),
      ...(dto.goalConfig && {
        goalConfig: dto.goalConfig as unknown as Prisma.InputJsonValue,
      }),
      ...(dto.mapLayout && {
        mapLayout: dto.mapLayout as unknown as Prisma.InputJsonValue,
      }),
      ...(dto.allowedBlocks && { allowedBlocks: dto.allowedBlocks }),
      ...(dto.maxBlocks !== undefined && { maxBlocks: dto.maxBlocks }),
      ...(dto.targetBlocks !== undefined && { targetBlocks: dto.targetBlocks }),
      ...(dto.rewardXp !== undefined && { rewardXp: dto.rewardXp }),
      ...(dto.isPublished !== undefined && { isPublished: dto.isPublished }),
    };

    return this.prisma.level.update({
      where: { id: levelId },
      data,
    });
  }

  /**
   * Delete teacher level
   */
  async deleteTeacherLevel(creatorId: number, levelId: number, userRole: Role) {
    const level = await this.prisma.level.findUnique({
      where: { id: levelId },
    });

    if (!level) {
      throw new NotFoundException(`Level with ID ${levelId} not found`);
    }

    if (level.creatorId !== creatorId && userRole !== Role.ADMIN) {
      throw new ForbiddenException('You can only delete levels that you created');
    }

    await this.prisma.level.delete({
      where: { id: levelId },
    });

    return { message: 'Level deleted successfully', id: levelId };
  }

  /**
   * Submit student code for simulation execution and progress grading
   */
  async submitSolution(userId: number, levelId: number, dto: SubmitLevelDto) {
    const level = await this.prisma.level.findUnique({
      where: { id: levelId },
    });

    if (!level) {
      throw new NotFoundException(`Level with ID ${levelId} not found`);
    }

    // Handle autosave only
    if (dto.saveOnly) {
      await this.prisma.userLevelProgress.upsert({
        where: { userId_levelId: { userId, levelId } },
        update: { savedCode: dto.code as unknown as Prisma.InputJsonValue },
        create: {
          userId,
          levelId,
          status: LevelStatus.UNLOCKED,
          savedCode: dto.code as unknown as Prisma.InputJsonValue,
        },
      });
      return { saved: true };
    }

    const startConfig = level.startConfig as unknown as StartConfig;
    const goalConfig = level.goalConfig as unknown as GoalConfig;
    const mapLayout = level.mapLayout as unknown as MapLayout;

    // Run deterministic grid simulation engine
    const simResult: SimulationResult = SimulationEngine.simulate({
      gridWidth: level.gridWidth,
      gridHeight: level.gridHeight,
      startConfig,
      goalConfig,
      mapLayout,
      instructions: dto.code,
    });

    let starsAwarded = 0;
    let xpAwarded = 0;

    if (simResult.isSuccess) {
      // Base: 1 star for reaching goal
      starsAwarded = 1;

      // 3 stars if within targetBlocks
      if (level.targetBlocks && dto.blockCount <= level.targetBlocks) {
        starsAwarded = 3;
      } else if (level.maxBlocks && dto.blockCount <= level.maxBlocks) {
        // 2 stars if within maxBlocks
        starsAwarded = 2;
      } else if (level.targetBlocks && dto.blockCount <= level.targetBlocks + 2) {
        // 2 stars if close to targetBlocks
        starsAwarded = 2;
      }

      // Check existing progress to decide XP reward
      const existingProgress = await this.prisma.userLevelProgress.findUnique({
        where: { userId_levelId: { userId, levelId } },
      });

      const wasAlreadyCompleted = existingProgress?.status === LevelStatus.COMPLETED;

      if (!wasAlreadyCompleted && level.rewardXp > 0) {
        xpAwarded = level.rewardXp;
        await this.prisma.user.update({
          where: { id: userId },
          data: {
            xp: { increment: xpAwarded },
          },
        });
      }

      // Update or create progress
      const newStars = Math.max(existingProgress?.stars || 0, starsAwarded);
      const newBestBlocks = existingProgress?.bestBlockCount
        ? Math.min(existingProgress.bestBlockCount, dto.blockCount)
        : dto.blockCount;

      await this.prisma.userLevelProgress.upsert({
        where: { userId_levelId: { userId, levelId } },
        update: {
          status: LevelStatus.COMPLETED,
          stars: newStars,
          bestBlockCount: newBestBlocks,
          savedCode: dto.code as unknown as Prisma.InputJsonValue,
          completedAt: new Date(),
        },
        create: {
          userId,
          levelId,
          status: LevelStatus.COMPLETED,
          stars: newStars,
          bestBlockCount: newBestBlocks,
          savedCode: dto.code as unknown as Prisma.InputJsonValue,
          completedAt: new Date(),
        },
      });

      // Unlock next level in campaign if part of a chapter
      let nextLevelId: number | null = null;
      if (level.chapterId) {
        const nextLevel = await this.prisma.level.findFirst({
          where: {
            chapterId: level.chapterId,
            order: { gt: level.order ?? undefined },
            isPublished: true,
          },
          orderBy: { order: 'asc' },
        });

        if (nextLevel) {
          nextLevelId = nextLevel.id;
          await this.prisma.userLevelProgress.upsert({
            where: { userId_levelId: { userId, levelId: nextLevel.id } },
            update: {},
            create: {
              userId,
              levelId: nextLevel.id,
              status: LevelStatus.UNLOCKED,
            },
          });
        }
      }

      // Record submission log
      await this.prisma.levelSubmission.create({
        data: {
          userId,
          levelId,
          code: dto.code as unknown as Prisma.InputJsonValue,
          blockCount: dto.blockCount,
          isSuccess: true,
          starsAwarded,
          stepsTaken: simResult.stepsTaken,
        },
      });

      return {
        isSuccess: true,
        stars: starsAwarded,
        xpAwarded,
        stepsTaken: simResult.stepsTaken,
        finalPosition: simResult.finalPosition,
        traces: simResult.traces,
        collectedItems: simResult.collectedItems,
        nextLevelId,
      };
    } else {
      // Record failed submission
      await this.prisma.levelSubmission.create({
        data: {
          userId,
          levelId,
          code: dto.code as unknown as Prisma.InputJsonValue,
          blockCount: dto.blockCount,
          isSuccess: false,
          starsAwarded: 0,
          stepsTaken: simResult.stepsTaken,
        },
      });

      // Save user workspace even on failure
      await this.prisma.userLevelProgress.upsert({
        where: { userId_levelId: { userId, levelId } },
        update: {
          savedCode: dto.code as unknown as Prisma.InputJsonValue,
        },
        create: {
          userId,
          levelId,
          status: LevelStatus.UNLOCKED,
          savedCode: dto.code as unknown as Prisma.InputJsonValue,
        },
      });

      return {
        isSuccess: false,
        stars: 0,
        xpAwarded: 0,
        stepsTaken: simResult.stepsTaken,
        finalPosition: simResult.finalPosition,
        errorReason: simResult.errorReason,
        traces: simResult.traces,
        collectedItems: simResult.collectedItems,
        nextLevelId: null,
      };
    }
  }
}
