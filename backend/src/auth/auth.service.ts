import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Role } from '@prisma/client';
import bcrypt from 'bcryptjs';
import crypto from 'node:crypto';
import { UsersService, SanitizedUser } from '../users/index.js';
import { MailService } from '../mail/index.js';
import {
  SignUpDto,
  SignInDto,
  VerifyEmailDto,
  ResendCodeDto,
  ForgotPasswordDto,
  VerifyResetCodeDto,
  ResetPasswordDto,
} from './dto/index.js';

@Injectable()
export class AuthService {
  constructor(
    private readonly usersService: UsersService,
    private readonly mailService: MailService,
    private readonly jwtService: JwtService,
  ) {}

  /**
   * Helper to resolve an available, sanitized username.
   * If not supplied, falls back to name or email prefix with collision handling.
   */
  private async resolveUniqueUsername(
    suggestedUsername?: string,
    fallbackEmail?: string,
  ): Promise<string> {
    const raw = (
      suggestedUsername?.trim() ||
      fallbackEmail?.split('@')[0] ||
      'player'
    )
      .replace(/[^a-zA-Z0-9_-]/g, '_')
      .slice(0, 25);

    const base = raw.length >= 3 ? raw : `${raw}_${Math.floor(100 + Math.random() * 900)}`;

    let candidate = base;
    let attempts = 0;
    while (attempts < 5) {
      const existing = await this.usersService.findByUsername(candidate);
      if (!existing) {
        return candidate;
      }
      candidate = `${base.slice(0, 20)}_${Math.floor(1000 + Math.random() * 9000)}`;
      attempts++;
    }
    return `${base.slice(0, 16)}_${Date.now().toString().slice(-6)}`;
  }

  async signUp(
    signUpDto: SignUpDto,
    role: Role = Role.STUDENT,
  ): Promise<{ message: string; email: string }> {
    const genericSuccess = {
      message:
        'If this email is eligible for registration, a verification code has been sent to your email.',
      email: signUpDto.email.toLowerCase().trim(),
    };

    const existingEmail = await this.usersService.findByEmail(signUpDto.email);

    // Case 1: Account already exists and is verified
    // Anti-enumeration: Do not disclose existence; notify real owner by email
    if (existingEmail && existingEmail.isEmailVerified) {
      await this.mailService.sendAccountExistsNotification(
        existingEmail.email,
        existingEmail.username,
      );
      return genericSuccess;
    }

    const resolvedUsername = signUpDto.username
      ? signUpDto.username.trim()
      : await this.resolveUniqueUsername(signUpDto.name, signUpDto.email);

    // Case 2: Account exists but is unverified (re-registration flow)
    if (existingEmail && !existingEmail.isEmailVerified) {
      if (resolvedUsername !== existingEmail.username) {
        const existingUsername = await this.usersService.findByUsername(
          resolvedUsername,
        );
        if (existingUsername && existingUsername.id !== existingEmail.id) {
          throw new ConflictException('Username is already taken');
        }
      }

      const passwordHash = await bcrypt.hash(signUpDto.password, 10);
      const verificationCode = this.mailService.generateOtp();
      const verificationCodeExpiresAt = new Date(Date.now() + 15 * 60 * 1000);

      await this.usersService.updateUnverifiedUser(existingEmail.id, {
        username: resolvedUsername,
        passwordHash,
        verificationCode,
        verificationCodeExpiresAt,
      });

      await this.mailService.sendVerificationOtp(
        existingEmail.email,
        resolvedUsername,
        verificationCode,
      );

      return genericSuccess;
    }

    // Case 3: Completely new email
    const existingUsername = await this.usersService.findByUsername(
      resolvedUsername,
    );
    if (existingUsername) {
      throw new ConflictException('Username is already taken');
    }

    const passwordHash = await bcrypt.hash(signUpDto.password, 10);
    const verificationCode = this.mailService.generateOtp();
    const verificationCodeExpiresAt = new Date(Date.now() + 15 * 60 * 1000);

    const user = await this.usersService.create({
      email: signUpDto.email,
      username: resolvedUsername,
      passwordHash,
      role,
      verificationCode,
      verificationCodeExpiresAt,
      isEmailVerified: false,
    });

    await this.mailService.sendVerificationOtp(
      user.email,
      user.username,
      verificationCode,
    );

    return genericSuccess;
  }

  async verifyEmail(
    verifyEmailDto: VerifyEmailDto,
  ): Promise<{ message: string }> {
    const user = await this.usersService.findByEmail(verifyEmailDto.email);
    if (!user) {
      throw new BadRequestException('Invalid or expired verification request');
    }

    if (user.isEmailVerified) {
      throw new BadRequestException('Email is already verified');
    }

    if (!user.verificationCode || !user.verificationCodeExpiresAt) {
      throw new BadRequestException(
        'No active verification code found. Please request a new one.',
      );
    }

    if (new Date() > user.verificationCodeExpiresAt) {
      throw new BadRequestException(
        'Verification code has expired. Please request a new code.',
      );
    }

    if (user.verificationCode !== verifyEmailDto.code.trim()) {
      throw new BadRequestException('Invalid verification code');
    }

    await this.usersService.markEmailAsVerified(user.id);

    return {
      message: 'Email verified successfully! You may now sign in.',
    };
  }

  async resendCode(
    resendCodeDto: ResendCodeDto,
  ): Promise<{ message: string }> {
    const genericSuccess = {
      message:
        'If an unverified account exists for this email, a new 6-digit verification code has been sent.',
    };

    const user = await this.usersService.findByEmail(resendCodeDto.email);
    if (!user || user.isEmailVerified) {
      return genericSuccess;
    }

    const newOtp = this.mailService.generateOtp();
    const expiresAt = new Date(Date.now() + 15 * 60 * 1000);

    await this.usersService.setVerificationCode(user.id, newOtp, expiresAt);
    await this.mailService.sendVerificationOtp(
      user.email,
      user.username,
      newOtp,
    );

    return genericSuccess;
  }

  async generateTokens(user: { id: number; email: string; role: Role }) {
    const accessPayload = {
      sub: user.id,
      email: user.email,
      role: user.role,
      type: 'access' as const,
    };

    const refreshPayload = {
      sub: user.id,
      email: user.email,
      role: user.role,
      type: 'refresh' as const,
    };

    const [accessToken, refreshToken] = await Promise.all([
      this.jwtService.signAsync(accessPayload, { expiresIn: '15m' }),
      this.jwtService.signAsync(refreshPayload, { expiresIn: '7d' }),
    ]);

    return { accessToken, refreshToken };
  }

  async signIn(
    signInDto: SignInDto,
  ): Promise<{ accessToken: string; refreshToken: string; user: SanitizedUser }> {
    const user = await this.usersService.findByEmail(signInDto.email);
    if (!user) {
      // Execute dummy timing compare to mitigate username enumeration via timing analysis
      const dummySalt = '$2a$10$wK1y3s5mJ4p7Ff9pU0nLe.';
      await bcrypt.compare(signInDto.password, dummySalt);
      throw new UnauthorizedException('Invalid email or password');
    }

    const isPasswordValid = await bcrypt.compare(
      signInDto.password,
      user.passwordHash,
    );
    if (!isPasswordValid) {
      throw new UnauthorizedException('Invalid email or password');
    }

    if (!user.isEmailVerified) {
      throw new ForbiddenException(
        'Please verify your email before logging in. Check your inbox for your 6-digit verification code.',
      );
    }

    const { accessToken, refreshToken } = await this.generateTokens(user);

    return {
      accessToken,
      refreshToken,
      user: this.usersService.sanitize(user),
    };
  }

  async refreshTokens(
    refreshToken?: string,
  ): Promise<{ accessToken: string; refreshToken: string; user: SanitizedUser }> {
    if (!refreshToken) {
      throw new UnauthorizedException('Refresh token is required');
    }

    try {
      const payload = await this.jwtService.verifyAsync<{
        sub: number;
        email: string;
        role: Role;
        type?: string;
      }>(refreshToken);

      if (payload.type !== 'refresh') {
        throw new UnauthorizedException('Invalid token type');
      }

      const user = await this.usersService.findById(payload.sub);
      if (!user) {
        throw new UnauthorizedException('User account no longer exists');
      }

      const tokens = await this.generateTokens(user);

      return {
        ...tokens,
        user: this.usersService.sanitize(user),
      };
    } catch {
      throw new UnauthorizedException('Invalid or expired refresh token');
    }
  }

  /**
   * Completes Google OAuth login, onboarding, and secure account linking.
   * - If existing user by googleId: logs in directly, preserving existing role.
   * - If existing user by email:
   *   - If existing local account is UNVERIFIED: strictly REJECTS auto-linking to prevent account takeover.
   *   - If existing local account is VERIFIED: safely links the Google account and logs in.
   * - If completely new user: registers account with Google-verified status and requested role.
   */
  async handleGoogleUser(params: {
    googleProfile: {
      id: string;
      email: string;
      name: string;
      isEmailVerified: boolean;
      picture?: string;
    };
    requestedRole?: Role;
  }): Promise<{
    user: SanitizedUser;
    accessToken: string;
    refreshToken: string;
    isNewUser: boolean;
  }> {
    const { googleProfile, requestedRole } = params;
    const email = googleProfile.email.toLowerCase().trim();

    if (!googleProfile.isEmailVerified) {
      throw new ForbiddenException(
        'The Google account email is not verified.',
      );
    }

    let user = await this.usersService.findByGoogleId(googleProfile.id);
    let isNewUser = false;

    if (!user) {
      const existingByEmail = await this.usersService.findByEmail(email);

      if (existingByEmail) {
        // Account Linking Security Rule:
        // Never auto-link an unverified local account to a Google login.
        if (!existingByEmail.isEmailVerified) {
          throw new ForbiddenException(
            'An unverified account with this email already exists. Please verify your email before linking your Google account.',
          );
        }

        // Account is already linked to a different Google account
        if (existingByEmail.googleId && existingByEmail.googleId !== googleProfile.id) {
          throw new ConflictException(
            'This account is already linked to a different Google account.',
          );
        }

        // Safe Account Linking: verified local account linked to Google account
        user = await this.usersService.linkGoogleAccount(
          existingByEmail.id,
          googleProfile.id,
        );
      } else {
        // Completely new user onboarding via Google
        isNewUser = true;
        const role =
          requestedRole && (requestedRole === Role.TEACHER || requestedRole === Role.STUDENT)
            ? requestedRole
            : Role.STUDENT;

        const username = await this.resolveUniqueUsername(
          googleProfile.name,
          email,
        );

        // Generate a strong random password hash for OAuth accounts
        const randomPassword = crypto.randomBytes(32).toString('hex');
        const passwordHash = await bcrypt.hash(randomPassword, 10);

        user = await this.usersService.create({
          email,
          username,
          passwordHash,
          googleId: googleProfile.id,
          role,
          isEmailVerified: true,
        });
      }
    }

    const { accessToken, refreshToken } = await this.generateTokens(user);

    return {
      user: this.usersService.sanitize(user),
      accessToken,
      refreshToken,
      isNewUser,
    };
  }

  /**
   * Sets or updates password for an authenticated account (e.g. Google-authenticated users).
   */
  async setPassword(
    userId: number,
    newPassword: string,
  ): Promise<{ message: string }> {
    const user = await this.usersService.findById(userId);
    if (!user) {
      throw new UnauthorizedException('User account no longer exists');
    }

    const passwordHash = await bcrypt.hash(newPassword, 10);
    await this.usersService.setPassword(userId, passwordHash);

    return {
      message:
        'Password updated successfully! You can now sign in with either your password or Google.',
    };
  }

  private hashResetCode(code: string): string {
    return crypto.createHash('sha256').update(code.trim()).digest('hex');
  }

  private isResetCodeValid(storedHash: string, providedCode: string): boolean {
    const providedHash = this.hashResetCode(providedCode);
    const storedBuf = Buffer.from(storedHash, 'utf8');
    const providedBuf = Buffer.from(providedHash, 'utf8');
    if (storedBuf.length !== providedBuf.length) {
      return false;
    }
    return crypto.timingSafeEqual(storedBuf, providedBuf);
  }

  private async validatePasswordResetCode(email: string, code: string) {
    const user = await this.usersService.findByEmail(email);
    if (
      !user ||
      !user.isEmailVerified ||
      !user.passwordResetCode ||
      !user.passwordResetCodeExpiresAt
    ) {
      throw new BadRequestException('Invalid or expired password reset code');
    }

    if (new Date() > user.passwordResetCodeExpiresAt) {
      throw new BadRequestException(
        'Password reset code has expired. Please request a new code.',
      );
    }

    if (!this.isResetCodeValid(user.passwordResetCode, code)) {
      throw new BadRequestException('Invalid or expired password reset code');
    }

    return user;
  }

  /**
   * Initiates a password reset by sending a 6-digit OTP to verified accounts.
   * Implements strict anti-enumeration: always returns a generic success message.
   */
  async forgotPassword(
    forgotPasswordDto: ForgotPasswordDto,
  ): Promise<{ message: string }> {
    const genericSuccess = {
      message:
        'If an account exists for this email, a 6-digit password reset code has been sent.',
    };

    const user = await this.usersService.findByEmail(forgotPasswordDto.email);
    if (!user || !user.isEmailVerified) {
      return genericSuccess;
    }

    const resetOtp = this.mailService.generateOtp();
    const codeHash = this.hashResetCode(resetOtp);
    const expiresAt = new Date(Date.now() + 15 * 60 * 1000);

    await this.usersService.setPasswordResetCode(user.id, codeHash, expiresAt);
    await this.mailService.sendPasswordResetOtp(
      user.email,
      user.username,
      resetOtp,
    );

    return genericSuccess;
  }

  /**
   * Validates a 6-digit password reset OTP without consuming it,
   * allowing multi-step UIs to confirm the code before setting a new password.
   */
  async verifyResetCode(
    verifyResetCodeDto: VerifyResetCodeDto,
  ): Promise<{ message: string }> {
    await this.validatePasswordResetCode(
      verifyResetCodeDto.email,
      verifyResetCodeDto.code,
    );

    return {
      message: 'Password reset code verified. You may now set a new password.',
    };
  }

  /**
   * Validates the 6-digit password reset OTP, updates the user's password hash,
   * and clears the reset code so it cannot be reused.
   */
  async resetPassword(
    resetPasswordDto: ResetPasswordDto,
  ): Promise<{ message: string }> {
    const user = await this.validatePasswordResetCode(
      resetPasswordDto.email,
      resetPasswordDto.code,
    );

    const passwordHash = await bcrypt.hash(resetPasswordDto.newPassword, 10);
    await this.usersService.resetPassword(user.id, passwordHash);

    return {
      message:
        'Password has been reset successfully. You may now sign in with your new password.',
    };
  }
}
