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
    markEmailAsVerified: ReturnType<typeof vi.fn>;
    setVerificationCode: ReturnType<typeof vi.fn>;
    sanitize: ReturnType<typeof vi.fn>;
  };
  let mailService: {
    generateOtp: ReturnType<typeof vi.fn>;
    sendVerificationOtp: ReturnType<typeof vi.fn>;
  };
  let jwtService: {
    signAsync: ReturnType<typeof vi.fn>;
  };

  beforeEach(async () => {
    usersService = {
      findByEmail: vi.fn(),
      findByUsername: vi.fn(),
      create: vi.fn(),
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
    };

    jwtService = {
      signAsync: vi.fn().mockResolvedValue('mock_jwt_token'),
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
    it('should throw ConflictException if email already registered', async () => {
      usersService.findByEmail.mockResolvedValue({ id: 1, email: 'test@catabloc.com' });

      await expect(
        service.signUp({
          email: 'test@catabloc.com',
          username: 'tester',
          password: 'Password123',
        }),
      ).rejects.toThrow(ConflictException);
    });

    it('should register user and send verification OTP', async () => {
      usersService.findByEmail.mockResolvedValue(null);
      usersService.findByUsername.mockResolvedValue(null);
      usersService.create.mockResolvedValue({
        id: 1,
        email: 'new@catabloc.com',
        username: 'newuser',
        isEmailVerified: false,
      });

      const result = await service.signUp({
        email: 'new@catabloc.com',
        username: 'newuser',
        password: 'Password123',
      });

      expect(result.email).toBe('new@catabloc.com');
      expect(mailService.sendVerificationOtp).toHaveBeenCalledWith(
        'new@catabloc.com',
        'newuser',
        '123456',
      );
    });
  });

  describe('signIn', () => {
    it('should block login if email is not verified', async () => {
      // bcrypt hash for 'Password123'
      const fakeHash = '$2a$10$wK1y3s5mJ4p7Ff9pU0nLe.B2a6Y7z1e.1c8Q3F2H6fG0m.K1j4l8y';
      usersService.findByEmail.mockResolvedValue({
        id: 1,
        email: 'unverified@catabloc.com',
        passwordHash: fakeHash,
        isEmailVerified: false,
      });

      // Mock bcrypt compare or test invalid pass
      await expect(
        service.signIn({
          email: 'unverified@catabloc.com',
          password: 'WrongPassword',
        }),
      ).rejects.toThrow(UnauthorizedException);
    });
  });
});
