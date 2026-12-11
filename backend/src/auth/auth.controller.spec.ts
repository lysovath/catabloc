import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import {
  AuthController,
  REFRESH_COOKIE_NAME,
  getRefreshCookieOptions,
} from './auth.controller.js';
import type { AuthService } from './auth.service.js';
import type { Response, Request } from 'express';

describe('AuthController & getRefreshCookieOptions', () => {
  const originalEnv = { ...process.env };

  beforeEach(() => {
    process.env = { ...originalEnv };
  });

  afterEach(() => {
    process.env = { ...originalEnv };
  });

  describe('getRefreshCookieOptions()', () => {
    it('should return development defaults when NODE_ENV is development', () => {
      process.env.NODE_ENV = 'development';
      delete process.env.COOKIE_SAME_SITE;
      delete process.env.COOKIE_DOMAIN;
      delete process.env.COOKIE_SECURE;

      const options = getRefreshCookieOptions();

      expect(options).toEqual({
        httpOnly: true,
        secure: false,
        sameSite: 'lax',
        path: '/',
        maxAge: 7 * 24 * 60 * 60 * 1000,
      });
      expect(options.partitioned).toBeUndefined();
    });

    it('should return production cross-site defaults when NODE_ENV is production', () => {
      process.env.NODE_ENV = 'production';
      delete process.env.COOKIE_SAME_SITE;
      delete process.env.COOKIE_DOMAIN;
      delete process.env.COOKIE_SECURE;

      const options = getRefreshCookieOptions();

      expect(options).toEqual({
        httpOnly: true,
        secure: true,
        sameSite: 'none',
        path: '/',
        maxAge: 7 * 24 * 60 * 60 * 1000,
        partitioned: true,
      });
    });

    it('should honor custom COOKIE_DOMAIN when specified', () => {
      process.env.NODE_ENV = 'production';
      process.env.COOKIE_DOMAIN = '.catabloc.com';

      const options = getRefreshCookieOptions();

      expect(options.domain).toBe('.catabloc.com');
      expect(options.sameSite).toBe('none');
      expect(options.secure).toBe(true);
      expect(options.partitioned).toBe(true);
    });

    it('should honor custom COOKIE_SAME_SITE override', () => {
      process.env.NODE_ENV = 'production';
      process.env.COOKIE_SAME_SITE = 'lax';

      const options = getRefreshCookieOptions();

      expect(options.sameSite).toBe('lax');
    });

    it('should honor COOKIE_SECURE="true" in development', () => {
      process.env.NODE_ENV = 'development';
      process.env.COOKIE_SECURE = 'true';

      const options = getRefreshCookieOptions();

      expect(options.secure).toBe(true);
      expect(options.sameSite).toBe('lax');
    });
  });

  describe('AuthController cookie methods', () => {
    let controller: AuthController;
    let authService: Partial<AuthService>;
    let mockResponse: Partial<Response>;

    beforeEach(() => {
      process.env.NODE_ENV = 'production';

      authService = {
        signIn: vi.fn().mockResolvedValue({
          accessToken: 'mock_access_token',
          refreshToken: 'mock_refresh_token',
          user: {
            id: 1,
            email: 'test@catabloc.com',
            username: 'testuser',
            role: 'STUDENT',
            isEmailVerified: true,
            createdAt: new Date(),
            updatedAt: new Date(),
          },
        }),
        refreshTokens: vi.fn().mockResolvedValue({
          accessToken: 'mock_new_access_token',
          refreshToken: 'mock_new_refresh_token',
          user: {
            id: 1,
            email: 'test@catabloc.com',
            username: 'testuser',
            role: 'STUDENT',
            isEmailVerified: true,
            createdAt: new Date(),
            updatedAt: new Date(),
          },
        }),
      };

      mockResponse = {
        cookie: vi.fn(),
        clearCookie: vi.fn(),
      };

      controller = new AuthController(authService as AuthService);
    });

    it('signIn should set cookie using getRefreshCookieOptions()', async () => {
      const result = await controller.signIn(
        { email: 'test@catabloc.com', password: 'Password123' },
        mockResponse as Response,
      );

      expect(result.accessToken).toBe('mock_access_token');
      expect(mockResponse.cookie).toHaveBeenCalledWith(
        REFRESH_COOKIE_NAME,
        'mock_refresh_token',
        expect.objectContaining({
          httpOnly: true,
          secure: true,
          sameSite: 'none',
          partitioned: true,
          path: '/',
        }),
      );
    });

    it('refresh should read cookie and set rotated cookie using getRefreshCookieOptions()', async () => {
      const mockRequest = {
        cookies: {
          [REFRESH_COOKIE_NAME]: 'mock_old_refresh_token',
        },
      } as unknown as Request;

      const result = await controller.refresh(
        mockRequest,
        mockResponse as Response,
      );

      expect(authService.refreshTokens).toHaveBeenCalledWith(
        'mock_old_refresh_token',
      );
      expect(result.accessToken).toBe('mock_new_access_token');
      expect(mockResponse.cookie).toHaveBeenCalledWith(
        REFRESH_COOKIE_NAME,
        'mock_new_refresh_token',
        expect.objectContaining({
          httpOnly: true,
          secure: true,
          sameSite: 'none',
          partitioned: true,
          path: '/',
        }),
      );
    });

    it('logout should call clearCookie with matching cookie options', () => {
      const result = controller.logout(mockResponse as Response);

      expect(result).toEqual({ message: 'Logged out successfully.' });
      expect(mockResponse.clearCookie).toHaveBeenCalledWith(
        REFRESH_COOKIE_NAME,
        expect.objectContaining({
          httpOnly: true,
          secure: true,
          sameSite: 'none',
          partitioned: true,
          path: '/',
        }),
      );
    });

    it('forgotPassword should delegate to authService.forgotPassword', async () => {
      authService.forgotPassword = vi.fn().mockResolvedValue({
        message:
          'If an account exists for this email, a 6-digit password reset code has been sent.',
      });

      const dto = { email: 'test@catabloc.com' };
      const result = await controller.forgotPassword(dto);

      expect(authService.forgotPassword).toHaveBeenCalledWith(dto);
      expect(result.message).toContain('password reset code');
    });

    it('verifyResetCode should delegate to authService.verifyResetCode', async () => {
      authService.verifyResetCode = vi.fn().mockResolvedValue({
        message: 'Password reset code verified. You may now set a new password.',
      });

      const dto = { email: 'test@catabloc.com', code: '482910' };
      const result = await controller.verifyResetCode(dto);

      expect(authService.verifyResetCode).toHaveBeenCalledWith(dto);
      expect(result.message).toContain('verified');
    });

    it('resetPassword should delegate to authService.resetPassword', async () => {
      authService.resetPassword = vi.fn().mockResolvedValue({
        message:
          'Password has been reset successfully. You may now sign in with your new password.',
      });

      const dto = {
        email: 'test@catabloc.com',
        code: '482910',
        newPassword: 'NewPassword2026',
      };
      const result = await controller.resetPassword(dto);

      expect(authService.resetPassword).toHaveBeenCalledWith(dto);
      expect(result.message).toContain('reset successfully');
    });
  });
});
