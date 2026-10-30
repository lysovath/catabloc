import { Test, TestingModule } from '@nestjs/testing';
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { Role } from '@prisma/client';
import { AuthService } from '../src/auth/auth.service.js';
import { UsersService } from '../src/users/index.js';
import { MailService } from '../src/mail/index.js';
import { JwtService } from '@nestjs/jwt';
import { UnauthorizedException } from '@nestjs/common';

describe('AuthService', () => {
  let service: AuthService;
  let usersService: {
    findByEmail: ReturnType<typeof vi.fn>;
    findByUsername: ReturnType<typeof vi.fn>;
    findById: ReturnType<typeof vi.fn>;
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
      findById: vi.fn(),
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

  describe('signUp with role', () => {
    it('should register teacher account with role TEACHER', async () => {
      usersService.findByEmail.mockResolvedValue(null);
      usersService.findByUsername.mockResolvedValue(null);
      usersService.create.mockImplementation((dto) =>
        Promise.resolve({ id: 10, ...dto, isEmailVerified: false }),
      );

      const result = await service.signUp(
        {
          name: 'Teacher Jane',
          email: 'jane@catabloc.com',
          password: 'Password123',
        },
        Role.TEACHER,
      );

      expect(result.message).toContain('If this email is eligible');
      expect(usersService.create).toHaveBeenCalledWith(
        expect.objectContaining({
          email: 'jane@catabloc.com',
          role: Role.TEACHER,
        }),
      );
    });

    it('should register student account with role STUDENT by default', async () => {
      usersService.findByEmail.mockResolvedValue(null);
      usersService.findByUsername.mockResolvedValue(null);
      usersService.create.mockImplementation((dto) =>
        Promise.resolve({ id: 11, ...dto, isEmailVerified: false }),
      );

      const result = await service.signUp(
        {
          email: 'student@catabloc.com',
          username: 'student_cat',
          password: 'Password123',
        },
        Role.STUDENT,
      );

      expect(result.message).toContain('If this email is eligible');
      expect(usersService.create).toHaveBeenCalledWith(
        expect.objectContaining({
          email: 'student@catabloc.com',
          username: 'student_cat',
          role: Role.STUDENT,
        }),
      );
    });
  });

  describe('signIn', () => {
    it('should block login if email is not verified', async () => {
      usersService.findByEmail.mockResolvedValue({
        id: 1,
        email: 'unverified@catabloc.com',
        passwordHash:
          '$2a$10$wK1y3s5mJ4p7Ff9pU0nLe.B2a6Y7z1e.1c8Q3F2H6fG0m.K1j4l8y',
        isEmailVerified: false,
        role: Role.STUDENT,
      });

      await expect(
        service.signIn({
          email: 'unverified@catabloc.com',
          password: 'WrongPassword',
        }),
      ).rejects.toThrow(UnauthorizedException);
    });
  });

  describe('handleGoogleUser', () => {
    it('creates new user with requested role when user does not exist', async () => {
      usersService.findByEmail.mockResolvedValue(null);
      usersService.findByUsername.mockResolvedValue(null);
      usersService.create.mockImplementation((dto) =>
        Promise.resolve({ id: 50, ...dto }),
      );

      const result = await service.handleGoogleUser({
        googleProfile: {
          id: 'google-sub-1',
          email: 'newteacher@catabloc.com',
          name: 'Professor Meow',
          isEmailVerified: true,
        },
        requestedRole: Role.TEACHER,
      });

      expect(result.isNewUser).toBe(true);
      expect(usersService.create).toHaveBeenCalledWith(
        expect.objectContaining({
          email: 'newteacher@catabloc.com',
          role: Role.TEACHER,
          isEmailVerified: true,
        }),
      );
      expect(jwtService.signAsync).toHaveBeenCalledWith(
        expect.objectContaining({ role: Role.TEACHER }),
        expect.any(Object),
      );
    });

    it('preserves existing database role and ignores query role if user already exists', async () => {
      usersService.findByEmail.mockResolvedValue({
        id: 99,
        email: 'existingstudent@catabloc.com',
        username: 'existing_student',
        role: Role.STUDENT, // Already a student in DB!
        isEmailVerified: true,
      });

      const result = await service.handleGoogleUser({
        googleProfile: {
          id: 'google-sub-2',
          email: 'existingstudent@catabloc.com',
          name: 'Existing Student',
          isEmailVerified: true,
        },
        requestedRole: Role.TEACHER, // Attempting to escalate or change role via query param
      });

      expect(result.isNewUser).toBe(false);
      expect(usersService.create).not.toHaveBeenCalled();
      expect(jwtService.signAsync).toHaveBeenCalledWith(
        expect.objectContaining({ role: Role.STUDENT }),
        expect.any(Object),
      );
    });
  });
});
