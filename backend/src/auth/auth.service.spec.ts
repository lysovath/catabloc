import { Test, TestingModule } from '@nestjs/testing';
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { AuthService } from './auth.service.js';
import { UsersService } from '../users/index.js';
import { MailService } from '../mail/index.js';
import { JwtService } from '@nestjs/jwt';
import { ConflictException, UnauthorizedException } from '@nestjs/common';

describe('AuthService', () => {
  let service: AuthService;
  let usersService: {
    findByEmail: ReturnType<typeof vi.fn>;
    findByUsername: ReturnType<typeof vi.fn>;
    create: ReturnType<typeof vi.fn>;
    updateUnverifiedUser: ReturnType<typeof vi.fn>;
    markEmailAsVerified: ReturnType<typeof vi.fn>;
    setVerificationCode: ReturnType<typeof vi.fn>;
    sanitize: ReturnType<typeof vi.fn>;
  };
  let mailService: {
    generateOtp: ReturnType<typeof vi.fn>;
    sendVerificationOtp: ReturnType<typeof vi.fn>;
    sendAccountExistsNotification: ReturnType<typeof vi.fn>;
  };
  let jwtService: {
    signAsync: ReturnType<typeof vi.fn>;
    verifyAsync: ReturnType<typeof vi.fn>;
  };

  beforeEach(async () => {
    usersService = {
      findByEmail: vi.fn(),
      findByUsername: vi.fn(),
      create: vi.fn(),
      updateUnverifiedUser: vi.fn(),
      markEmailAsVerified: vi.fn(),
      setVerificationCode: vi.fn(),
      sanitize: vi.fn((u) => {
        const {
          passwordHash: _hash,
          verificationCode: _code,
          verificationCodeExpiresAt: _exp,
          ...safe
        } = u;
        return safe;
      }),
    };

    mailService = {
      generateOtp: vi.fn().mockReturnValue('123456'),
      sendVerificationOtp: vi.fn().mockResolvedValue(undefined),
      sendAccountExistsNotification: vi.fn().mockResolvedValue(undefined),
    };

    jwtService = {
      signAsync: vi.fn().mockResolvedValue('mock_jwt_token'),
      verifyAsync: vi.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AuthService,
        { provide: UsersService, useValue: usersService },
        { provide: MailService, useValue: mailService },
        { provide: JwtService, useValue: jwtService },
      ],
    }).compile();

    service = module.get<AuthService>(AuthService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('signUp', () => {
    it('should send account exists email and return generic success if email already verified (anti-enumeration)', async () => {
      usersService.findByEmail.mockResolvedValue({
        id: 1,
        email: 'verified@catabloc.com',
        username: 'existing_user',
        isEmailVerified: true,
      });

      const result = await service.signUp({
        email: 'verified@catabloc.com',
        username: 'another_user',
        password: 'Password123',
      });

      expect(result.message).toContain('If this email is eligible');
      expect(mailService.sendAccountExistsNotification).toHaveBeenCalledWith(
        'verified@catabloc.com',
        'existing_user',
      );
      expect(usersService.create).not.toHaveBeenCalled();
      expect(usersService.updateUnverifiedUser).not.toHaveBeenCalled();
    });

    it('should refresh credentials and send new OTP if email exists but is unverified', async () => {
      usersService.findByEmail.mockResolvedValue({
        id: 2,
        email: 'pending@catabloc.com',
        username: 'pending_user',
        isEmailVerified: false,
      });
      usersService.updateUnverifiedUser.mockResolvedValue({
        id: 2,
        email: 'pending@catabloc.com',
        username: 'pending_user',
        isEmailVerified: false,
      });

      const result = await service.signUp({
        email: 'pending@catabloc.com',
        username: 'pending_user',
        password: 'NewPassword123',
      });

      expect(result.message).toContain('If this email is eligible');
      expect(usersService.updateUnverifiedUser).toHaveBeenCalled();
      expect(mailService.sendVerificationOtp).toHaveBeenCalledWith(
        'pending@catabloc.com',
        'pending_user',
        '123456',
      );
    });

    it('should register brand new user and send verification OTP', async () => {
      usersService.findByEmail.mockResolvedValue(null);
      usersService.findByUsername.mockResolvedValue(null);
      usersService.create.mockResolvedValue({
        id: 3,
        email: 'brandnew@catabloc.com',
        username: 'brandnew',
        isEmailVerified: false,
      });

      const result = await service.signUp({
        email: 'brandnew@catabloc.com',
        username: 'brandnew',
        password: 'Password123',
      });

      expect(result.message).toContain('If this email is eligible');
      expect(usersService.create).toHaveBeenCalled();
      expect(mailService.sendVerificationOtp).toHaveBeenCalledWith(
        'brandnew@catabloc.com',
        'brandnew',
        '123456',
      );
    });

    it('should throw ConflictException if username is taken by another account', async () => {
      usersService.findByEmail.mockResolvedValue(null);
      usersService.findByUsername.mockResolvedValue({
        id: 99,
        username: 'taken_user',
      });

      await expect(
        service.signUp({
          email: 'different@catabloc.com',
          username: 'taken_user',
          password: 'Password123',
        }),
      ).rejects.toThrow(ConflictException);
    });
  });

  describe('signIn', () => {
    it('should block login if email is not verified', async () => {
      const fakeHash =
        '$2a$10$wK1y3s5mJ4p7Ff9pU0nLe.B2a6Y7z1e.1c8Q3F2H6fG0m.K1j4l8y';
      usersService.findByEmail.mockResolvedValue({
        id: 1,
        email: 'unverified@catabloc.com',
        passwordHash: fakeHash,
        isEmailVerified: false,
      });

      await expect(
        service.signIn({
          email: 'unverified@catabloc.com',
          password: 'WrongPassword',
        }),
      ).rejects.toThrow(UnauthorizedException);
    });
  });
});
