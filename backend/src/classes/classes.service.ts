import {
  ConflictException,
  ForbiddenException,
  Injectable,
  InternalServerErrorException,
  NotFoundException,
} from '@nestjs/common';
import { LevelStatus, Prisma } from '@prisma/client';
import { randomInt } from 'node:crypto';
import { PrismaService } from '../prisma/prisma.service.js';
import { TasksService } from '../tasks/tasks.service.js';
import { TaskStatus } from '../tasks/dto/index.js';
import {
  ClassDetailResponseDto,
  ClassSummaryDto,
  CreateClassDto,
  DeleteClassResponseDto,
  TeacherClassDetailDto,
  TeacherClassResponseDto,
  UpdateClassDto,
} from './dto/index.js';

const CLASS_CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const CLASS_CODE_LENGTH = 8;
const MAX_CODE_GENERATION_ATTEMPTS = 5;

const TEACHER_CLASS_INCLUDE = {
  teacher: {
    select: { id: true, username: true },
  },
  _count: {
    select: { enrollments: true, tasks: true, invitations: true },
  },
} as const;

type TeacherClassRecord = Prisma.ClassGetPayload<{
  include: typeof TEACHER_CLASS_INCLUDE;
}>;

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

  /**
   * Create a new classroom owned by the authenticated teacher/admin.
   */
  async createClass(
    teacherId: number,
    dto: CreateClassDto,
  ): Promise<TeacherClassResponseDto> {
    const name = dto.name.trim();
    const description =
      dto.description === undefined || dto.description === null
        ? null
        : dto.description.trim();

    if (dto.code) {
      const normalizedCode = dto.code.trim().toUpperCase();
      try {
        const created = await this.prisma.class.create({
          data: {
            name,
            description,
            code: normalizedCode,
            teacherId,
          },
          include: TEACHER_CLASS_INCLUDE,
        });
        return this.toTeacherClassResponse(created);
      } catch (error) {
        if (this.isUniqueConstraintError(error)) {
          throw new ConflictException('Classroom code is already in use');
        }
        throw error;
      }
    }

    for (let attempt = 0; attempt < MAX_CODE_GENERATION_ATTEMPTS; attempt++) {
      const code = this.generateClassCode();
      try {
        const created = await this.prisma.class.create({
          data: {
            name,
            description,
            code,
            teacherId,
          },
          include: TEACHER_CLASS_INCLUDE,
        });
        return this.toTeacherClassResponse(created);
      } catch (error) {
        if (this.isUniqueConstraintError(error)) {
          continue;
        }
        throw error;
      }
    }

    throw new InternalServerErrorException(
      'Unable to generate a unique classroom code',
    );
  }

  /**
   * List all classrooms created by the authenticated teacher/admin.
   */
  async getTeacherClasses(
    teacherId: number,
  ): Promise<TeacherClassResponseDto[]> {
    const classes = await this.prisma.class.findMany({
      where: { teacherId },
      orderBy: { createdAt: 'desc' },
      include: TEACHER_CLASS_INCLUDE,
    });

    return classes.map((cls) => this.toTeacherClassResponse(cls));
  }

  /**
   * Get details and enrolled students for a classroom owned by the requesting user.
   */
  async getTeacherClassById(
    teacherId: number,
    classId: number,
  ): Promise<TeacherClassDetailDto> {
    const cls = await this.prisma.class.findUnique({
      where: { id: classId },
      include: {
        ...TEACHER_CLASS_INCLUDE,
        enrollments: {
          orderBy: { enrolledAt: 'desc' },
          include: {
            student: {
              select: { id: true, username: true, email: true },
            },
          },
        },
      },
    });

    if (!cls) {
      throw new NotFoundException(`Class with ID ${classId} not found`);
    }

    if (cls.teacherId !== teacherId) {
      throw new ForbiddenException(
        'You can only access classrooms that belong to you',
      );
    }

    return {
      ...this.buildTeacherClassFields(cls),
      students: cls.enrollments.map((enr) => ({
        id: enr.student.id,
        username: enr.student.username,
        email: enr.student.email,
        enrolledAt: enr.enrolledAt,
      })),
    };
  }

  /**
   * Update a classroom's name or description after verifying creator ownership.
   */
  async updateClass(
    teacherId: number,
    classId: number,
    dto: UpdateClassDto,
  ): Promise<TeacherClassResponseDto> {
    await this.assertTeacherOwnsClass(teacherId, classId, 'update');

    const data: Prisma.ClassUpdateInput = {
      ...(dto.name !== undefined && { name: dto.name.trim() }),
      ...(dto.description !== undefined && {
        description: dto.description === null ? null : dto.description.trim(),
      }),
    };

    const updated = await this.prisma.class.update({
      where: { id: classId },
      data,
      include: TEACHER_CLASS_INCLUDE,
    });

    return this.toTeacherClassResponse(updated);
  }

  /**
   * Delete a classroom after verifying creator ownership.
   */
  async deleteClass(
    teacherId: number,
    classId: number,
  ): Promise<DeleteClassResponseDto> {
    await this.assertTeacherOwnsClass(teacherId, classId, 'delete');

    await this.prisma.class.delete({
      where: { id: classId },
    });

    return {
      deleted: true,
      id: classId,
    };
  }

  private async assertTeacherOwnsClass(
    teacherId: number,
    classId: number,
    action: 'access' | 'update' | 'delete',
  ): Promise<void> {
    const cls = await this.prisma.class.findUnique({
      where: { id: classId },
      select: { id: true, teacherId: true },
    });

    if (!cls) {
      throw new NotFoundException(`Class with ID ${classId} not found`);
    }

    if (cls.teacherId !== teacherId) {
      throw new ForbiddenException(
        `You can only ${action} classrooms that belong to you`,
      );
    }
  }

  private buildTeacherClassFields(cls: TeacherClassRecord) {
    return {
      id: cls.id,
      name: cls.name,
      description: cls.description,
      code: cls.code,
      teacherId: cls.teacherId,
      teacher: cls.teacher,
      studentCount: cls._count.enrollments,
      taskCount: cls._count.tasks,
      invitationCount: cls._count.invitations,
      createdAt: cls.createdAt,
      updatedAt: cls.updatedAt,
    };
  }

  private toTeacherClassResponse(
    cls: TeacherClassRecord,
  ): TeacherClassResponseDto {
    return this.buildTeacherClassFields(cls);
  }

  private generateClassCode(): string {
    let code = '';
    for (let i = 0; i < CLASS_CODE_LENGTH; i++) {
      code += CLASS_CODE_ALPHABET[randomInt(CLASS_CODE_ALPHABET.length)];
    }
    return code;
  }

  private isUniqueConstraintError(error: unknown): boolean {
    return (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === 'P2002'
    );
  }
}
