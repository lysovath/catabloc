import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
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
import type { JwtPayload } from './strategies/jwt.strategy.js';

@Injectable()
export class AuthService {
  constructor(
    private readonly usersService: UsersService,
    private readonly mailService: MailService,
    private readonly jwtService: JwtService,
  ) {}

  async signUp(signUpDto: SignUpDto): Promise<{ message: string; email: string }> {
    const existingEmail = await this.usersService.findByEmail(signUpDto.email);
    if (existingEmail) {
      throw new ConflictException('Email is already registered');
    }

    const existingUsername = await this.usersService.findByUsername(
      signUpDto.username,
    );
    if (existingUsername) {
      throw new ConflictException('Username is already taken');
    }

    const passwordHash = await bcrypt.hash(signUpDto.password, 10);
    const verificationCode = this.mailService.generateOtp();
    const verificationCodeExpiresAt = new Date(Date.now() + 15 * 60 * 1000); // 15 minutes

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

    return {
      message:
        'Registration successful. Please check your email for your 6-digit verification code.',
      email: user.email,
    };
  }

  async verifyEmail(
    verifyEmailDto: VerifyEmailDto,
  ): Promise<{ message: string }> {
    const user = await this.usersService.findByEmail(verifyEmailDto.email);
    if (!user) {
      throw new NotFoundException('Account not found');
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
    const user = await this.usersService.findByEmail(resendCodeDto.email);
    if (!user) {
      throw new NotFoundException('No account found with this email');
    }

    if (user.isEmailVerified) {
      throw new BadRequestException('Email is already verified');
    }

    const newOtp = this.mailService.generateOtp();
    const expiresAt = new Date(Date.now() + 15 * 60 * 1000);

    await this.usersService.setVerificationCode(user.id, newOtp, expiresAt);
    await this.mailService.sendVerificationOtp(
      user.email,
      user.username,
      newOtp,
    );

    return {
      message: 'A new 6-digit verification code has been sent to your email.',
    };
  }

  async signIn(
    signInDto: SignInDto,
  ): Promise<{ accessToken: string; user: SanitizedUser }> {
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

    const payload: JwtPayload = {
      sub: user.id,
      email: user.email,
      role: user.role,
    };

    const accessToken = await this.jwtService.signAsync(payload);

    return {
      accessToken,
      user: this.usersService.sanitize(user),
    };
  }
}
