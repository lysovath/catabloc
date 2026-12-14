import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/index.js';
import type { User, Prisma } from '@prisma/client';

export type SanitizedUser = Omit<
  User,
  | 'passwordHash'
  | 'verificationCode'
  | 'verificationCodeExpiresAt'
  | 'passwordResetCode'
  | 'passwordResetCodeExpiresAt'
>;

@Injectable()
export class UsersService {
  constructor(private readonly prisma: PrismaService) {}

  async findByEmail(email: string): Promise<User | null> {
    return this.prisma.user.findUnique({
      where: { email: email.toLowerCase().trim() },
    });
  }

  async findByUsername(username: string): Promise<User | null> {
    return this.prisma.user.findUnique({
      where: { username: username.trim() },
    });
  }

  async findByGoogleId(googleId: string): Promise<User | null> {
    return this.prisma.user.findUnique({
      where: { googleId },
    });
  }

  async findById(id: number): Promise<User | null> {
    return this.prisma.user.findUnique({
      where: { id },
    });
  }

  async create(data: Prisma.UserCreateInput): Promise<User> {
    return this.prisma.user.create({
      data: {
        ...data,
        email: data.email.toLowerCase().trim(),
        username: data.username.trim(),
      },
    });
  }

  async linkGoogleAccount(id: number, googleId: string): Promise<User> {
    return this.prisma.user.update({
      where: { id },
      data: {
        googleId,
        isEmailVerified: true,
      },
    });
  }

  async setPassword(id: number, passwordHash: string): Promise<User> {
    return this.prisma.user.update({
      where: { id },
      data: { passwordHash },
    });
  }

  async updateUnverifiedUser(
    id: number,
    data: {
      username?: string;
      passwordHash?: string;
      verificationCode?: string;
      verificationCodeExpiresAt?: Date;
    },
  ): Promise<User> {
    return this.prisma.user.update({
      where: { id },
      data: {
        ...data,
        ...(data.username ? { username: data.username.trim() } : {}),
      },
    });
  }

  async markEmailAsVerified(id: number): Promise<User> {
    return this.prisma.user.update({
      where: { id },
      data: {
        isEmailVerified: true,
        verificationCode: null,
        verificationCodeExpiresAt: null,
      },
    });
  }

  async setVerificationCode(
    id: number,
    code: string,
    expiresAt: Date,
  ): Promise<User> {
    return this.prisma.user.update({
      where: { id },
      data: {
        verificationCode: code,
        verificationCodeExpiresAt: expiresAt,
      },
    });
  }

  async setPasswordResetCode(
    id: number,
    codeHash: string,
    expiresAt: Date,
  ): Promise<User> {
    return this.prisma.user.update({
      where: { id },
      data: {
        passwordResetCode: codeHash,
        passwordResetCodeExpiresAt: expiresAt,
      },
    });
  }

  async resetPassword(id: number, passwordHash: string): Promise<User> {
    return this.prisma.user.update({
      where: { id },
      data: {
        passwordHash,
        passwordResetCode: null,
        passwordResetCodeExpiresAt: null,
      },
    });
  }

  sanitize(user: User): SanitizedUser {
    const {
      passwordHash: _,
      verificationCode: __,
      verificationCodeExpiresAt: ___,
      passwordResetCode: ____,
      passwordResetCodeExpiresAt: _____,
      ...safeUser
    } = user;
    return safeUser;
  }
}
