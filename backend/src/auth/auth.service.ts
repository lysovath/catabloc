import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import bcrypt from 'bcryptjs';
import { UsersService, SanitizedUser } from '../users/index.js';
import { MailService } from '../mail/index.js';
import {
  SignUpDto,
  SignInDto,
  VerifyEmailDto,
  ResendCodeDto,
} from './dto/index.js';

@Injectable()
export class AuthService {
  constructor(
    private readonly usersService: UsersService,
    private readonly mailService: MailService,
    private readonly jwtService: JwtService,
  ) {}

  async signUp(
    signUpDto: SignUpDto,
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

    // Case 2: Account exists but is unverified (re-registration flow)
    if (existingEmail && !existingEmail.isEmailVerified) {
      if (signUpDto.username.trim() !== existingEmail.username) {
        const existingUsername = await this.usersService.findByUsername(
          signUpDto.username,
        );
        if (existingUsername && existingUsername.id !== existingEmail.id) {
          throw new ConflictException('Username is already taken');
        }
      }

      const passwordHash = await bcrypt.hash(signUpDto.password, 10);
      const verificationCode = this.mailService.generateOtp();
      const verificationCodeExpiresAt = new Date(Date.now() + 15 * 60 * 1000);

      await this.usersService.updateUnverifiedUser(existingEmail.id, {
        username: signUpDto.username,
        passwordHash,
        verificationCode,
        verificationCodeExpiresAt,
      });

      await this.mailService.sendVerificationOtp(
        existingEmail.email,
        signUpDto.username.trim(),
        verificationCode,
      );

      return genericSuccess;
    }

    // Case 3: Completely new email
    const existingUsername = await this.usersService.findByUsername(
      signUpDto.username,
    );
    if (existingUsername) {
      throw new ConflictException('Username is already taken');
    }

    const passwordHash = await bcrypt.hash(signUpDto.password, 10);
    const verificationCode = this.mailService.generateOtp();
    const verificationCodeExpiresAt = new Date(Date.now() + 15 * 60 * 1000);

    const user = await this.usersService.create({
      email: signUpDto.email,
      username: signUpDto.username,
      passwordHash,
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

  async generateTokens(user: { id: number; email: string; role: string }) {
    const accessPayload = {
      sub: user.id,
      email: user.email,
      role: user.role,
      type: 'access' as const,
    };

    const refreshPayload = {
      sub: user.id,
      email: user.email,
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
}
