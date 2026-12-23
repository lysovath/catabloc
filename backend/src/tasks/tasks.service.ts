import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { LevelStatus, Prisma, Role } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service.js';
import {
  CreateTaskDto,
  DeleteTaskResponseDto,
  GetClassTasksQueryDto,
  TaskDetailResponseDto,
  TaskLevelInputDto,
  TaskStatus,
  TaskStatusFilter,
  TaskSummaryItemDto,
  TeacherTaskResponseDto,
  UpcomingTaskDto,
  UpdateTaskDto,
} from './dto/index.js';

const TEACHER_TASK_INCLUDE = {
  class: {
    select: { id: true, name: true, teacherId: true },
  },
  taskLevels: {
    include: {
      level: {
        select: {
          id: true,
          title: true,
          slug: true,
          difficulty: true,
          rewardXp: true,
          isOfficial: true,
          isPublished: true,
        },
      },
    },
    orderBy: { order: 'asc' as const },
  },
} as const;

type TeacherTaskRecord = Prisma.TaskGetPayload<{
  include: typeof TEACHER_TASK_INCLUDE;
}>;

export interface TaskWithLevels {
  id: number;
  title: string;
  description: string | null;
  classId: number;
  weekNumber: number | null;
  dueDate: Date | null;
  isAssigned: boolean;
  assignedAt: Date | null;
  taskLevels: Array<{
    id?: number;
    levelId: number;
    order?: number;
    level?: any;
  }>;
}

@Injectable()
export class TasksService {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * Helper to dynamically calculate task progress and completion status
   * derived strictly from UserLevelProgress records.
   */
  computeTaskProgress(
    task: TaskWithLevels,
    progressMap: Map<number, { status: LevelStatus }>,
    now: Date,
  ): {
    totalLevels: number;
    completedLevels: number;
    completionPercentage: number;
    status: TaskStatus;
  } {
    const totalLevels = task.taskLevels.length;
    const completedLevels = task.taskLevels.filter((tl) => {
      const prog = progressMap.get(tl.levelId);
      return prog?.status === LevelStatus.COMPLETED;
    }).length;

    const completionPercentage =
      totalLevels === 0 ? 0 : Math.round((completedLevels / totalLevels) * 100);

    let status: TaskStatus;
    if (totalLevels > 0 && completedLevels === totalLevels) {
      status = TaskStatus.COMPLETED;
    } else if (
      task.dueDate &&
      new Date(task.dueDate).getTime() < now.getTime()
    ) {
      status = TaskStatus.OVERDUE;
    } else if (completedLevels > 0) {
      status = TaskStatus.IN_PROGRESS;
    } else {
      status = TaskStatus.NOT_STARTED;
    }

    return {
      totalLevels,
      completedLevels,
      completionPercentage,
      status,
    };
  }

  /**
   * Get all tasks assigned to a class with progress and optional status filter
   */
  async getClassTasks(
    studentId: number,
    classId: number,
    query?: GetClassTasksQueryDto,
  ): Promise<TaskSummaryItemDto[]> {
    const cls = await this.prisma.class.findUnique({
      where: { id: classId },
      select: { id: true },
    });

    if (!cls) {
      throw new NotFoundException(`Class with ID ${classId} not found`);
    }

    const enrollment = await this.prisma.classEnrollment.findUnique({
      where: {
        classId_studentId: { classId, studentId },
      },
    });

    if (!enrollment) {
      throw new ForbiddenException(
        `You are not enrolled in class with ID ${classId}`,
      );
    }

    const tasks = await this.prisma.task.findMany({
      where: {
        classId,
        isAssigned: true,
      },
      include: {
        taskLevels: {
          select: { levelId: true },
          orderBy: { order: 'asc' },
        },
      },
      orderBy: [
        { weekNumber: 'asc' },
        { dueDate: 'asc' },
        { createdAt: 'asc' },
      ],
    });

    const levelIds = tasks.flatMap((t) => t.taskLevels.map((tl) => tl.levelId));
    const progresses =
      levelIds.length > 0
        ? await this.prisma.userLevelProgress.findMany({
            where: {
              userId: studentId,
              levelId: { in: levelIds },
            },
            select: {
              levelId: true,
              status: true,
            },
          })
        : [];

    const progressMap = new Map<number, { status: LevelStatus }>(
      progresses.map((p) => [p.levelId, p]),
    );

    const now = new Date();
    const items: TaskSummaryItemDto[] = [];
    const statusFilter = query?.status || TaskStatusFilter.ALL;

    for (const task of tasks) {
      const { totalLevels, completedLevels, completionPercentage, status } =
        this.computeTaskProgress(task, progressMap, now);

      if (
        statusFilter !== TaskStatusFilter.ALL &&
        status !== (statusFilter as unknown as TaskStatus)
      ) {
        continue;
      }

      items.push({
        id: task.id,
        title: task.title,
        description: task.description,
        classId: task.classId,
        weekNumber: task.weekNumber,
        dueDate: task.dueDate,
        isAssigned: task.isAssigned,
        assignedAt: task.assignedAt,
        totalLevels,
        completedLevels,
        completionPercentage,
        status,
      });
    }

    return items;
  }

  /**
   * Get single task details, including assigned levels and student level progress
   */
  async getTaskDetails(
    studentId: number,
    taskId: number,
  ): Promise<TaskDetailResponseDto> {
    const task = await this.prisma.task.findUnique({
      where: { id: taskId },
      include: {
        class: {
          select: { id: true, name: true },
        },
        taskLevels: {
          include: {
            level: {
              select: {
                id: true,
                title: true,
                slug: true,
                difficulty: true,
                rewardXp: true,
              },
            },
          },
          orderBy: { order: 'asc' },
        },
      },
    });

    if (!task || !task.isAssigned) {
      throw new NotFoundException(`Task with ID ${taskId} not found`);
    }

    const enrollment = await this.prisma.classEnrollment.findUnique({
      where: {
        classId_studentId: { classId: task.classId, studentId },
      },
    });

    if (!enrollment) {
      throw new ForbiddenException(
        `You are not enrolled in the class for task with ID ${taskId}`,
      );
    }

    const levelIds = task.taskLevels.map((tl) => tl.levelId);
    const progresses =
      levelIds.length > 0
        ? await this.prisma.userLevelProgress.findMany({
            where: {
              userId: studentId,
              levelId: { in: levelIds },
            },
            select: {
              levelId: true,
              status: true,
              stars: true,
              bestBlockCount: true,
              completedAt: true,
            },
          })
        : [];

    const progressMap = new Map<number, any>(
      progresses.map((p) => [p.levelId, p]),
    );

    const now = new Date();
    const { totalLevels, completedLevels, completionPercentage, status } =
      this.computeTaskProgress(task, progressMap, now);

    const levels = task.taskLevels.map((tl) => {
      const prog = progressMap.get(tl.levelId);
      return {
        id: tl.id,
        levelId: tl.levelId,
        order: tl.order,
        title: tl.level.title,
        slug: tl.level.slug,
        difficulty: tl.level.difficulty,
        rewardXp: tl.level.rewardXp,
        studentProgress: prog
          ? {
              status: prog.status,
              stars: prog.stars,
              bestBlockCount: prog.bestBlockCount,
              completedAt: prog.completedAt,
            }
          : null,
      };
    });

    return {
      id: task.id,
      title: task.title,
      description: task.description,
      classId: task.classId,
      className: task.class.name,
      weekNumber: task.weekNumber,
      dueDate: task.dueDate,
      isAssigned: task.isAssigned,
      assignedAt: task.assignedAt,
      totalLevels,
      completedLevels,
      completionPercentage,
      status,
      levels,
    };
  }

  /**
   * Get upcoming incomplete tasks with future deadlines across all enrolled classes
   */
  async getUpcomingTasks(
    studentId: number,
    limit = 5,
  ): Promise<UpcomingTaskDto[]> {
    const enrollments = await this.prisma.classEnrollment.findMany({
      where: { studentId },
      include: {
        class: {
          include: {
            tasks: {
              where: { isAssigned: true },
              include: {
                taskLevels: {
                  select: { levelId: true },
                },
              },
            },
          },
        },
      },
    });

    const allLevelIds = new Set<number>();
    for (const enr of enrollments) {
      for (const t of enr.class.tasks) {
        for (const tl of t.taskLevels) {
          allLevelIds.add(tl.levelId);
        }
      }
    }

    const progresses =
      allLevelIds.size > 0
        ? await this.prisma.userLevelProgress.findMany({
            where: {
              userId: studentId,
              levelId: { in: Array.from(allLevelIds) },
            },
            select: {
              levelId: true,
              status: true,
            },
          })
        : [];

    const progressMap = new Map<number, { status: LevelStatus }>(
      progresses.map((p) => [p.levelId, p]),
    );

    const now = new Date();
    const upcomingCandidates: UpcomingTaskDto[] = [];

    for (const enr of enrollments) {
      const cls = enr.class;
      for (const task of cls.tasks) {
        const { totalLevels, completedLevels, completionPercentage, status } =
          this.computeTaskProgress(task, progressMap, now);

        if (
          status !== TaskStatus.COMPLETED &&
          task.dueDate &&
          new Date(task.dueDate).getTime() >= now.getTime()
        ) {
          upcomingCandidates.push({
            id: task.id,
            title: task.title,
            description: task.description,
            classId: cls.id,
            className: cls.name,
            weekNumber: task.weekNumber,
            dueDate: task.dueDate,
            totalLevels,
            completedLevels,
            completionPercentage,
            status,
          });
        }
      }
    }

    upcomingCandidates.sort((a, b) => {
      const timeA = a.dueDate ? new Date(a.dueDate).getTime() : Infinity;
      const timeB = b.dueDate ? new Date(b.dueDate).getTime() : Infinity;
      return timeA - timeB;
    });

    return upcomingCandidates.slice(0, limit);
  }

  /**
   * Create a new task for a classroom with metadata and ordered levels.
   */
  async createTask(
    userId: number,
    userRole: Role,
    classId: number,
    dto: CreateTaskDto,
  ): Promise<TeacherTaskResponseDto> {
    await this.assertClassManagerAccess(userId, userRole, classId);

    const now = new Date();
    const dueDate = this.parseAndValidateDueDate(dto.dueDate, now);
    const resolvedLevels = await this.validateAndResolveTaskLevels(
      userId,
      userRole,
      dto.levels ?? [],
    );

    const isAssigned = dto.isAssigned ?? true;
    const assignedAt = isAssigned ? now : null;
    const description =
      dto.description === undefined || dto.description === null
        ? null
        : dto.description.trim();

    const created = await this.prisma.task.create({
      data: {
        title: dto.title.trim(),
        description,
        classId,
        weekNumber: dto.weekNumber ?? null,
        dueDate,
        isAssigned,
        assignedAt,
        ...(resolvedLevels.length > 0 && {
          taskLevels: {
            create: resolvedLevels.map((item) => ({
              levelId: item.levelId,
              order: item.order,
            })),
          },
        }),
      },
      include: TEACHER_TASK_INCLUDE,
    });

    return this.toTeacherTaskResponse(created);
  }

  /**
   * List all tasks (assigned and draft) for a classroom owned by the teacher (or any class for ADMIN).
   */
  async getTeacherClassTasks(
    userId: number,
    userRole: Role,
    classId: number,
  ): Promise<TeacherTaskResponseDto[]> {
    await this.assertClassManagerAccess(userId, userRole, classId);

    const tasks = await this.prisma.task.findMany({
      where: { classId },
      include: TEACHER_TASK_INCLUDE,
      orderBy: [
        { weekNumber: 'asc' },
        { dueDate: 'asc' },
        { createdAt: 'asc' },
      ],
    });

    return tasks.map((task) => this.toTeacherTaskResponse(task));
  }

  /**
   * Get full details for a single task (assigned or draft) for the owning teacher or ADMIN.
   */
  async getTeacherTaskById(
    userId: number,
    userRole: Role,
    taskId: number,
  ): Promise<TeacherTaskResponseDto> {
    const task = await this.prisma.task.findUnique({
      where: { id: taskId },
      include: TEACHER_TASK_INCLUDE,
    });

    if (!task) {
      throw new NotFoundException(`Task with ID ${taskId} not found`);
    }

    if (task.class.teacherId !== userId && userRole !== Role.ADMIN) {
      throw new ForbiddenException(
        'You can only access tasks for classes you teach',
      );
    }

    return this.toTeacherTaskResponse(task);
  }

  /**
   * Update a task's metadata, assignment state, and/or replace its ordered levels atomically.
   */
  async updateTask(
    userId: number,
    userRole: Role,
    taskId: number,
    dto: UpdateTaskDto,
  ): Promise<TeacherTaskResponseDto> {
    const existing = await this.prisma.task.findUnique({
      where: { id: taskId },
      select: {
        id: true,
        classId: true,
        isAssigned: true,
        assignedAt: true,
        dueDate: true,
        class: {
          select: { teacherId: true },
        },
      },
    });

    if (!existing) {
      throw new NotFoundException(`Task with ID ${taskId} not found`);
    }

    if (existing.class.teacherId !== userId && userRole !== Role.ADMIN) {
      throw new ForbiddenException(
        'You can only update tasks for classes you teach',
      );
    }

    const now = new Date();
    let dueDateUpdate: Date | null | undefined;
    if (dto.dueDate !== undefined) {
      if (dto.dueDate === null) {
        dueDateUpdate = null;
      } else {
        const parsed = this.parseDateOrThrow(dto.dueDate);
        const unchanged =
          existing.dueDate !== null &&
          parsed.getTime() === existing.dueDate.getTime();
        if (!unchanged && parsed.getTime() <= now.getTime()) {
          throw new BadRequestException('dueDate must be in the future');
        }
        dueDateUpdate = parsed;
      }
    }

    let assignedAtUpdate: Date | null | undefined;
    if (dto.isAssigned !== undefined) {
      if (dto.isAssigned && !existing.isAssigned) {
        assignedAtUpdate = now;
      } else if (!dto.isAssigned && existing.isAssigned) {
        assignedAtUpdate = null;
      }
    }

    const resolvedLevels =
      dto.levels !== undefined
        ? await this.validateAndResolveTaskLevels(userId, userRole, dto.levels)
        : undefined;

    const data: Prisma.TaskUpdateInput = {
      ...(dto.title !== undefined && { title: dto.title.trim() }),
      ...(dto.description !== undefined && {
        description: dto.description === null ? null : dto.description.trim(),
      }),
      ...(dto.weekNumber !== undefined && { weekNumber: dto.weekNumber }),
      ...(dueDateUpdate !== undefined && { dueDate: dueDateUpdate }),
      ...(dto.isAssigned !== undefined && { isAssigned: dto.isAssigned }),
      ...(assignedAtUpdate !== undefined && { assignedAt: assignedAtUpdate }),
    };

    const updated = await this.prisma.$transaction(async (tx) => {
      if (resolvedLevels !== undefined) {
        await tx.taskLevel.deleteMany({ where: { taskId } });
        if (resolvedLevels.length > 0) {
          await tx.taskLevel.createMany({
            data: resolvedLevels.map((item) => ({
              taskId,
              levelId: item.levelId,
              order: item.order,
            })),
          });
        }
      }

      return tx.task.update({
        where: { id: taskId },
        data,
        include: TEACHER_TASK_INCLUDE,
      });
    });

    return this.toTeacherTaskResponse(updated);
  }

  /**
   * Delete a task (cascading TaskLevel rows) after verifying ownership or ADMIN role.
   */
  async deleteTask(
    userId: number,
    userRole: Role,
    taskId: number,
  ): Promise<DeleteTaskResponseDto> {
    const existing = await this.prisma.task.findUnique({
      where: { id: taskId },
      select: {
        id: true,
        class: {
          select: { teacherId: true },
        },
      },
    });

    if (!existing) {
      throw new NotFoundException(`Task with ID ${taskId} not found`);
    }

    if (existing.class.teacherId !== userId && userRole !== Role.ADMIN) {
      throw new ForbiddenException(
        'You can only delete tasks for classes you teach',
      );
    }

    await this.prisma.task.delete({
      where: { id: taskId },
    });

    return {
      deleted: true,
      id: taskId,
    };
  }

  private async assertClassManagerAccess(
    userId: number,
    userRole: Role,
    classId: number,
  ): Promise<void> {
    const cls = await this.prisma.class.findUnique({
      where: { id: classId },
      select: { id: true, teacherId: true },
    });

    if (!cls) {
      throw new NotFoundException(`Class with ID ${classId} not found`);
    }

    if (cls.teacherId !== userId && userRole !== Role.ADMIN) {
      throw new ForbiddenException(
        'You can only manage tasks for classes you teach',
      );
    }
  }

  private async validateAndResolveTaskLevels(
    userId: number,
    userRole: Role,
    levels: TaskLevelInputDto[],
  ): Promise<Array<{ levelId: number; order: number }>> {
    if (levels.length === 0) {
      return [];
    }

    const seenIds = new Set<number>();
    const duplicateIds = new Set<number>();
    for (const item of levels) {
      if (seenIds.has(item.levelId)) {
        duplicateIds.add(item.levelId);
      } else {
        seenIds.add(item.levelId);
      }
    }

    if (duplicateIds.size > 0) {
      throw new BadRequestException(
        `Duplicate levelId(s) in task levels: ${Array.from(duplicateIds).join(', ')}`,
      );
    }

    const uniqueIds = Array.from(seenIds);
    const existingLevels = await this.prisma.level.findMany({
      where: { id: { in: uniqueIds } },
      select: {
        id: true,
        isOfficial: true,
        isPublished: true,
        creatorId: true,
      },
    });

    const levelMap = new Map(existingLevels.map((lvl) => [lvl.id, lvl]));
    const missingIds = uniqueIds.filter((id) => !levelMap.has(id));
    if (missingIds.length > 0) {
      throw new NotFoundException(
        `Level(s) not found: ${missingIds.join(', ')}`,
      );
    }

    if (userRole !== Role.ADMIN) {
      const forbiddenIds = existingLevels
        .filter(
          (lvl) =>
            !((lvl.isOfficial && lvl.isPublished) || lvl.creatorId === userId),
        )
        .map((lvl) => lvl.id);

      if (forbiddenIds.length > 0) {
        throw new ForbiddenException(
          `You do not have permission to attach level(s): ${forbiddenIds.join(', ')}`,
        );
      }
    }

    return levels.map((item, idx) => ({
      levelId: item.levelId,
      order: item.order ?? idx,
    }));
  }

  private parseDateOrThrow(value: string): Date {
    const parsed = new Date(value);
    if (Number.isNaN(parsed.getTime())) {
      throw new BadRequestException('dueDate must be a valid ISO-8601 date string');
    }
    return parsed;
  }

  private parseAndValidateDueDate(
    dueDate: string | null | undefined,
    now: Date,
  ): Date | null {
    if (dueDate === undefined || dueDate === null) {
      return null;
    }

    const parsed = this.parseDateOrThrow(dueDate);
    if (parsed.getTime() <= now.getTime()) {
      throw new BadRequestException('dueDate must be in the future');
    }
    return parsed;
  }

  private toTeacherTaskResponse(
    task: TeacherTaskRecord,
  ): TeacherTaskResponseDto {
    const levels = task.taskLevels.map((tl) => ({
      id: tl.id,
      levelId: tl.levelId,
      order: tl.order,
      title: tl.level.title,
      slug: tl.level.slug,
      difficulty: tl.level.difficulty,
      rewardXp: tl.level.rewardXp,
      isOfficial: tl.level.isOfficial,
      isPublished: tl.level.isPublished,
    }));

    return {
      id: task.id,
      title: task.title,
      description: task.description,
      classId: task.classId,
      className: task.class.name,
      weekNumber: task.weekNumber,
      dueDate: task.dueDate,
      isAssigned: task.isAssigned,
      assignedAt: task.assignedAt,
      totalLevels: levels.length,
      levels,
      createdAt: task.createdAt,
      updatedAt: task.updatedAt,
    };
  }
}
