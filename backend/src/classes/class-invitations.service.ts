import {
  BadRequestException,
  ForbiddenException,
  GoneException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Prisma, Role, type ClassInvitation } from '@prisma/client';
import { randomUUID } from 'node:crypto';
import { PrismaService } from '../prisma/prisma.service.js';
import {
  ClassInvitationResponseDto,
  CreateClassInvitationDto,
  InvitationPreviewResponseDto,
  JoinClassResponseDto,
  RevokeClassInvitationResponseDto,
} from './dto/index.js';

const DEFAULT_MAX_INVITATION_LINKS_PER_USER = 10;
const DEFAULT_FRONTEND_URL = 'http://localhost:5173';

@Injectable()
export class ClassInvitationsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly configService: ConfigService,
  ) {}

  /**
   * Create a UUIDv4 invitation link for a classroom, enforcing the per-user active link limit.
   */
  async createInvitation(
    userId: number,
    userRole: Role,
    classId: number,
    dto: CreateClassInvitationDto,
  ): Promise<ClassInvitationResponseDto> {
    await this.assertClassManagerAccess(userId, userRole, classId);

    const now = new Date();
    const expiresAt = this.parseAndValidateExpiresAt(dto.expiresAt, now);
    const maxLinks = this.getMaxInvitationsPerUser();

    const created = await this.prisma.$transaction(async (tx) => {
      // Serialize active-quota checks per creator to prevent concurrent over-creation.
      await tx.$queryRaw`SELECT id FROM users WHERE id = ${userId} FOR UPDATE`;

      const activeCount = await tx.classInvitation.count({
        where: {
          createdById: userId,
          OR: [{ expiresAt: null }, { expiresAt: { gt: now } }],
        },
      });

      if (activeCount >= maxLinks) {
        throw new BadRequestException(
          `You have reached the maximum limit of ${maxLinks} active invitation links`,
        );
      }

      return tx.classInvitation.create({
        data: {
          token: randomUUID(),
          classId,
          createdById: userId,
          expiresAt,
        },
      });
    });

    return this.toInvitationResponse(created, now);
  }

  /**
   * List all invitation links for a classroom owned by the teacher (or any class for ADMIN).
   */
  async listInvitations(
    userId: number,
    userRole: Role,
    classId: number,
  ): Promise<ClassInvitationResponseDto[]> {
    await this.assertClassManagerAccess(userId, userRole, classId);

    const invitations = await this.prisma.classInvitation.findMany({
      where: { classId },
      orderBy: { createdAt: 'desc' },
    });

    const now = new Date();
    return invitations.map((inv) => this.toInvitationResponse(inv, now));
  }

  /**
   * Revoke an invitation link early by deleting its row from the database.
   */
  async revokeInvitation(
    userId: number,
    userRole: Role,
    classId: number,
    invitationId: number,
  ): Promise<RevokeClassInvitationResponseDto> {
    await this.assertClassManagerAccess(userId, userRole, classId);

    const invitation = await this.prisma.classInvitation.findFirst({
      where: { id: invitationId, classId },
      select: { id: true },
    });

    if (!invitation) {
      throw new NotFoundException(
        `Invitation with ID ${invitationId} not found for class ${classId}`,
      );
    }

    await this.prisma.classInvitation.delete({
      where: { id: invitationId },
    });

    return {
      deleted: true,
      id: invitationId,
    };
  }

  /**
   * Preview classroom metadata for a valid, non-expired invitation token.
   */
  async previewInvitation(
    userId: number,
    token: string,
  ): Promise<InvitationPreviewResponseDto> {
    const invitation = await this.prisma.classInvitation.findUnique({
      where: { token },
      include: {
        class: {
          include: {
            teacher: {
              select: { id: true, username: true },
            },
          },
        },
      },
    });

    const validInvitation = this.assertValidInvitation(invitation);

    const enrollment = await this.prisma.classEnrollment.findUnique({
      where: {
        classId_studentId: {
          classId: validInvitation.classId,
          studentId: userId,
        },
      },
      select: { id: true },
    });

    return {
      token: validInvitation.token,
      classId: validInvitation.classId,
      className: validInvitation.class.name,
      classDescription: validInvitation.class.description,
      teacher: validInvitation.class.teacher,
      expiresAt: validInvitation.expiresAt,
      alreadyEnrolled: Boolean(enrollment),
    };
  }

  /**
   * Enroll the authenticated student in a classroom using an invitation token (idempotent).
   */
  async joinByInvitation(
    userId: number,
    token: string,
  ): Promise<JoinClassResponseDto> {
    const invitation = await this.prisma.classInvitation.findUnique({
      where: { token },
      include: {
        class: {
          select: { id: true, name: true, teacherId: true },
        },
      },
    });

    const validInvitation = this.assertValidInvitation(invitation);

    if (validInvitation.class.teacherId === userId) {
      throw new BadRequestException(
        'Teachers cannot enroll as students in their own class',
      );
    }

    const existing = await this.prisma.classEnrollment.findUnique({
      where: {
        classId_studentId: {
          classId: validInvitation.classId,
          studentId: userId,
        },
      },
    });

    if (existing) {
      return {
        classId: validInvitation.class.id,
        className: validInvitation.class.name,
        enrolledAt: existing.enrolledAt,
        alreadyEnrolled: true,
      };
    }

    try {
      const enrollment = await this.prisma.classEnrollment.create({
        data: {
          classId: validInvitation.classId,
          studentId: userId,
        },
      });

      return {
        classId: validInvitation.class.id,
        className: validInvitation.class.name,
        enrolledAt: enrollment.enrolledAt,
        alreadyEnrolled: false,
      };
    } catch (error) {
      if (this.isUniqueConstraintError(error)) {
        const concurrent = await this.prisma.classEnrollment.findUnique({
          where: {
            classId_studentId: {
              classId: validInvitation.classId,
              studentId: userId,
            },
          },
        });
        if (concurrent) {
          return {
            classId: validInvitation.class.id,
            className: validInvitation.class.name,
            enrolledAt: concurrent.enrolledAt,
            alreadyEnrolled: true,
          };
        }
      }
      throw error;
    }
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
        'You can only manage invitation links for classes you teach',
      );
    }
  }

  private assertValidInvitation<T extends { expiresAt: Date | null }>(
    invitation: T | null,
  ): T {
    if (!invitation) {
      throw new NotFoundException(
        'Invitation link is invalid or has been revoked',
      );
    }

    if (invitation.expiresAt && invitation.expiresAt.getTime() <= Date.now()) {
      throw new GoneException('Invitation link has expired');
    }

    return invitation;
  }

  private parseAndValidateExpiresAt(
    expiresAt: string | null | undefined,
    now: Date,
  ): Date | null {
    if (expiresAt === undefined || expiresAt === null) {
      return null;
    }

    const parsed = new Date(expiresAt);
    if (Number.isNaN(parsed.getTime())) {
      throw new BadRequestException('Invalid expiration date');
    }

    if (parsed.getTime() <= now.getTime()) {
      throw new BadRequestException('Expiration date must be in the future');
    }

    return parsed;
  }

  private getMaxInvitationsPerUser(): number {
    const raw = this.configService.get<string>('MAX_INVITATION_LINKS_PER_USER');
    const parsed = raw ? Number.parseInt(raw, 10) : Number.NaN;
    if (Number.isInteger(parsed) && parsed > 0) {
      return parsed;
    }
    return DEFAULT_MAX_INVITATION_LINKS_PER_USER;
  }

  private getFrontendBaseUrl(): string {
    const explicit = this.configService.get<string>('FRONTEND_URL')?.trim();
    if (explicit) {
      return explicit.replace(/\/$/, '');
    }

    const corsRaw =
      this.configService.get<string>('CORS_ORIGINS') ??
      this.configService.get<string>('CORS_ORIGIN') ??
      '';
    const firstCorsOrigin = corsRaw
      .split(',')
      .map((origin) => origin.trim())
      .find(Boolean);

    return (firstCorsOrigin || DEFAULT_FRONTEND_URL).replace(/\/$/, '');
  }

  private toInvitationResponse(
    invitation: ClassInvitation,
    now: Date,
  ): ClassInvitationResponseDto {
    const isExpired = Boolean(
      invitation.expiresAt && invitation.expiresAt.getTime() <= now.getTime(),
    );

    return {
      id: invitation.id,
      token: invitation.token,
      inviteUrl: `${this.getFrontendBaseUrl()}/join/${invitation.token}`,
      classId: invitation.classId,
      createdById: invitation.createdById,
      expiresAt: invitation.expiresAt,
      isExpired,
      createdAt: invitation.createdAt,
    };
  }

  private isUniqueConstraintError(error: unknown): boolean {
    return (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === 'P2002'
    );
  }
}
