import {
  Injectable,
  NotFoundException,
  ForbiddenException,
} from '@nestjs/common';
import { LevelStatus } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service.js';
import {
  TaskStatus,
  TaskStatusFilter,
  GetClassTasksQueryDto,
  TaskSummaryItemDto,
  UpcomingTaskDto,
  TaskDetailResponseDto,
} from './dto/index.js';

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
}
