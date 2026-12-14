import { describe, it, expect, beforeEach, vi } from 'vitest';
import { BadRequestException } from '@nestjs/common';
import bcrypt from 'bcryptjs';
import crypto from 'node:crypto';
import { AuthService } from './auth.service.js';
import type { UsersService } from '../users/index.js';
import type { MailService } from '../mail/index.js';
import type { JwtService } from '@nestjs/jwt';
import type { User } from '@prisma/client';

function createMockUser(overrides: Partial<User> = {}): User {
  return {
    id: 1,
    email: 'retrocat@catabloc.com',
    username: 'retrocat',
    passwordHash: 'existing_hash',
    googleId: null,
    role: 'STUDENT',
    isEmailVerified: true,
    verificationCode: null,
    verificationCodeExpiresAt: null,
    passwordResetCode: null,
    passwordResetCodeExpiresAt: null,
    xp: 0,
    streak: 0,
    level: 1,
    createdAt: new Date(),
    updatedAt: new Date(),
    ...overrides,
  };
}

describe('AuthService - Password Reset Flow', () => {
  let authService: AuthService;
  let usersService: {
    findByEmail: ReturnType<typeof vi.fn>;
    setPasswordResetCode: ReturnType<typeof vi.fn>;
    resetPassword: ReturnType<typeof vi.fn>;
  };
  let mailService: {
    generateOtp: ReturnType<typeof vi.fn>;
    sendPasswordResetOtp: ReturnType<typeof vi.fn>;
  };
  let jwtService: Partial<JwtService>;

  beforeEach(() => {
    usersService = {
      findByEmail: vi.fn(),
      setPasswordResetCode: vi.fn(),
      resetPassword: vi.fn(),
    };
    mailService = {
      generateOtp: vi.fn().mockReturnValue('482910'),
      sendPasswordResetOtp: vi.fn().mockResolvedValue(undefined),
    };
    jwtService = {};

    authService = new AuthService(
      usersService as unknown as UsersService,
      mailService as unknown as MailService,
      jwtService as JwtService,
    );
  });

  describe('forgotPassword()', () => {
    it('should store hashed 6-digit OTP and send reset email for verified user', async () => {
      const user = createMockUser();
      usersService.findByEmail.mockResolvedValue(user);

      const result = await authService.forgotPassword({
        email: 'retrocat@catabloc.com',
      });

      const expectedHash = crypto
        .createHash('sha256')
        .update('482910')
        .digest('hex');

      expect(result).toEqual({
        message:
          'If an account exists for this email, a 6-digit password reset code has been sent.',
      });
      expect(usersService.setPasswordResetCode).toHaveBeenCalledWith(
        user.id,
        expectedHash,
        expect.any(Date),
      );
      expect(mailService.sendPasswordResetOtp).toHaveBeenCalledWith(
        user.email,
        user.username,
        '482910',
      );
    });

    it('should return generic success without sending email if user does not exist', async () => {
      usersService.findByEmail.mockResolvedValue(null);

      const result = await authService.forgotPassword({
        email: 'nonexistent@catabloc.com',
      });

      expect(result).toEqual({
        message:
          'If an account exists for this email, a 6-digit password reset code has been sent.',
      });
      expect(usersService.setPasswordResetCode).not.toHaveBeenCalled();
      expect(mailService.sendPasswordResetOtp).not.toHaveBeenCalled();
    });

    it('should return generic success without sending email if user is unverified', async () => {
      usersService.findByEmail.mockResolvedValue(
        createMockUser({ isEmailVerified: false }),
      );

      const result = await authService.forgotPassword({
        email: 'retrocat@catabloc.com',
      });

      expect(result).toEqual({
        message:
          'If an account exists for this email, a 6-digit password reset code has been sent.',
      });
      expect(usersService.setPasswordResetCode).not.toHaveBeenCalled();
      expect(mailService.sendPasswordResetOtp).not.toHaveBeenCalled();
    });
  });

  describe('verifyResetCode()', () => {
    it('should succeed when reset code is valid and not expired', async () => {
      const codeHash = crypto
        .createHash('sha256')
        .update('482910')
        .digest('hex');
      usersService.findByEmail.mockResolvedValue(
        createMockUser({
          passwordResetCode: codeHash,
          passwordResetCodeExpiresAt: new Date(Date.now() + 10 * 60 * 1000),
        }),
      );

      const result = await authService.verifyResetCode({
        email: 'retrocat@catabloc.com',
        code: '482910',
      });

      expect(result).toEqual({
        message: 'Password reset code verified. You may now set a new password.',
      });
    });

    it('should throw BadRequestException when code is invalid', async () => {
      const codeHash = crypto
        .createHash('sha256')
        .update('482910')
        .digest('hex');
      usersService.findByEmail.mockResolvedValue(
        createMockUser({
          passwordResetCode: codeHash,
          passwordResetCodeExpiresAt: new Date(Date.now() + 10 * 60 * 1000),
        }),
      );

      await expect(
        authService.verifyResetCode({
          email: 'retrocat@catabloc.com',
          code: '000000',
        }),
      ).rejects.toThrow(BadRequestException);
    });

    it('should throw BadRequestException when code is expired', async () => {
      const codeHash = crypto
        .createHash('sha256')
        .update('482910')
        .digest('hex');
      usersService.findByEmail.mockResolvedValue(
        createMockUser({
          passwordResetCode: codeHash,
          passwordResetCodeExpiresAt: new Date(Date.now() - 1000),
        }),
      );

      await expect(
        authService.verifyResetCode({
          email: 'retrocat@catabloc.com',
          code: '482910',
        }),
      ).rejects.toThrow(BadRequestException);
    });

    it('should throw BadRequestException when user has no active reset code', async () => {
      usersService.findByEmail.mockResolvedValue(createMockUser());

      await expect(
        authService.verifyResetCode({
          email: 'retrocat@catabloc.com',
          code: '482910',
        }),
      ).rejects.toThrow(BadRequestException);
    });
  });

  describe('resetPassword()', () => {
    it('should hash new password and call usersService.resetPassword when code is valid', async () => {
      const codeHash = crypto
        .createHash('sha256')
        .update('482910')
        .digest('hex');
      usersService.findByEmail.mockResolvedValue(
        createMockUser({
          passwordResetCode: codeHash,
          passwordResetCodeExpiresAt: new Date(Date.now() + 10 * 60 * 1000),
        }),
      );

      const result = await authService.resetPassword({
        email: 'retrocat@catabloc.com',
        code: '482910',
        newPassword: 'NewPassword2026',
      });

      expect(result).toEqual({
        message:
          'Password has been reset successfully. You may now sign in with your new password.',
      });
      expect(usersService.resetPassword).toHaveBeenCalledTimes(1);
      const [calledUserId, calledHash] = usersService.resetPassword.mock.calls[0] as [
        number,
        string,
      ];
      expect(calledUserId).toBe(1);
      expect(await bcrypt.compare('NewPassword2026', calledHash)).toBe(true);
    });

    it('should throw BadRequestException and not update password when code is wrong', async () => {
      const codeHash = crypto
        .createHash('sha256')
        .update('482910')
        .digest('hex');
      usersService.findByEmail.mockResolvedValue(
        createMockUser({
          passwordResetCode: codeHash,
          passwordResetCodeExpiresAt: new Date(Date.now() + 10 * 60 * 1000),
        }),
      );

      await expect(
        authService.resetPassword({
          email: 'retrocat@catabloc.com',
          code: '999999',
          newPassword: 'NewPassword2026',
        }),
      ).rejects.toThrow(BadRequestException);
      expect(usersService.resetPassword).not.toHaveBeenCalled();
    });
  });
});
