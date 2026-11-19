import {
  Injectable,
  NotFoundException,
  ForbiddenException,
} from '@nestjs/common';
import { LevelStatus } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service.js';
import { TasksService } from '../tasks/tasks.service.js';
import { TaskStatus } from '../tasks/dto/index.js';
import { ClassSummaryDto, ClassDetailResponseDto } from './dto/index.js';

@Injectable()
export class ClassesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly tasksService: TasksService,
  ) {}

  /**
   * Get all classes the student is enrolled in with completion metrics
   */
  async getEnrolledClasses(studentId: number): Promise<ClassSummaryDto[]> {
    const enrollments = await this.prisma.classEnrollment.findMany({
      where: { studentId },
      include: {
        class: {
          include: {
            teacher: {
              select: { id: true, username: true },
            },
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
      orderBy: { enrolledAt: 'desc' },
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
    const classSummaries: ClassSummaryDto[] = [];

    for (const enr of enrollments) {
      const cls = enr.class;
      const totalTasksAssigned = cls.tasks.length;
      let totalTasksCompleted = 0;

      for (const task of cls.tasks) {
        const { status } = this.tasksService.computeTaskProgress(
          task,
          progressMap,
          now,
        );
        if (status === TaskStatus.COMPLETED) {
          totalTasksCompleted++;
        }
      }

      const completionPercentage =
        totalTasksAssigned === 0
          ? 0
          : Math.round((totalTasksCompleted / totalTasksAssigned) * 100);

      classSummaries.push({
        id: cls.id,
        name: cls.name,
        description: cls.description,
        teacher: cls.teacher,
        totalTasksAssigned,
        totalTasksCompleted,
        completionPercentage,
      });
    }

    return classSummaries;
  }

  /**
   * Get single class details and student completion stats
   */
  async getClassDetails(
    studentId: number,
    classId: number,
  ): Promise<ClassDetailResponseDto> {
    const cls = await this.prisma.class.findUnique({
      where: { id: classId },
      include: {
        teacher: {
          select: { id: true, username: true },
        },
        tasks: {
          where: { isAssigned: true },
          include: {
            taskLevels: {
              select: { levelId: true },
            },
          },
        },
      },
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

    const levelIds = cls.tasks.flatMap((t) => t.taskLevels.map((tl) => tl.levelId));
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
    const totalTasksAssigned = cls.tasks.length;
    let totalTasksCompleted = 0;

    for (const task of cls.tasks) {
      const { status } = this.tasksService.computeTaskProgress(
        task,
        progressMap,
        now,
      );
      if (status === TaskStatus.COMPLETED) {
        totalTasksCompleted++;
      }
    }

    const completionPercentage =
      totalTasksAssigned === 0
        ? 0
        : Math.round((totalTasksCompleted / totalTasksAssigned) * 100);

    return {
      id: cls.id,
      name: cls.name,
      description: cls.description,
      teacher: cls.teacher,
      totalTasksAssigned,
      totalTasksCompleted,
      completionPercentage,
      enrolledAt: enrollment.enrolledAt,
    };
  }
}
