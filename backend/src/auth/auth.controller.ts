import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Post,
  Req,
  Res,
  UseGuards,
} from '@nestjs/common';
import type { Request, Response, CookieOptions } from 'express';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { Role } from '@prisma/client';
import { AuthService } from './auth.service.js';
import {
  SignUpDto,
  SignInDto,
  VerifyEmailDto,
  ResendCodeDto,
  SignUpResponseDto,
  SignInResponseDto,
  MessageResponseDto,
  UserProfileDto,
  SetPasswordDto,
  ForgotPasswordDto,
  VerifyResetCodeDto,
  ResetPasswordDto,
} from './dto/index.js';
import { JwtAuthGuard } from './guards/jwt-auth.guard.js';
import { CurrentUser } from './decorators/current-user.decorator.js';
import type { SanitizedUser } from '../users/index.js';

export const REFRESH_COOKIE_NAME = 'refreshToken';

export function getRefreshCookieOptions(): CookieOptions {
  const isProduction = process.env.NODE_ENV === 'production';
  const sameSiteEnv = process.env.COOKIE_SAME_SITE as CookieOptions['sameSite'];

  return {
    httpOnly: true,
    secure: isProduction ? true : process.env.COOKIE_SECURE === 'true',
    sameSite: sameSiteEnv ?? (isProduction ? 'none' : 'lax'),
    path: '/',
    maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
    ...(isProduction ? { partitioned: true } : {}),
    ...(process.env.COOKIE_DOMAIN ? { domain: process.env.COOKIE_DOMAIN } : {}),
  };
}

@ApiTags('Authentication')
@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Post('signup/teacher')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({
    summary: 'Register a new teacher account',
    description:
      'Creates a new account hardcoded with role TEACHER and generates a 6-digit numeric OTP for email verification.',
  })
  @ApiResponse({
    status: 201,
    description: 'Registration request processed. If eligible, 6-digit OTP code is dispatched.',
    type: SignUpResponseDto,
  })
  @ApiResponse({
    status: 400,
    description: 'Validation failed (e.g. invalid email or password requirements not met).',
  })
  @ApiResponse({
    status: 409,
    description: 'Username already taken by another account.',
  })
  async signUpTeacher(
    @Body() signUpDto: SignUpDto,
  ): Promise<SignUpResponseDto> {
    return this.authService.signUp(signUpDto, Role.TEACHER);
  }

  @Post('signup/student')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({
    summary: 'Register a new student account',
    description:
      'Creates a new account hardcoded with role STUDENT and generates a 6-digit numeric OTP for email verification.',
  })
  @ApiResponse({
    status: 201,
    description: 'Registration request processed. If eligible, 6-digit OTP code is dispatched.',
    type: SignUpResponseDto,
  })
  @ApiResponse({
    status: 400,
    description: 'Validation failed.',
  })
  @ApiResponse({
    status: 409,
    description: 'Username already taken.',
  })
  async signUpStudent(
    @Body() signUpDto: SignUpDto,
  ): Promise<SignUpResponseDto> {
    return this.authService.signUp(signUpDto, Role.STUDENT);
  }

  @Post('signup')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({
    summary: 'Register a new account (default: student)',
    description:
      'Backwards-compatible registration endpoint defaulting to STUDENT role.',
  })
  @ApiResponse({
    status: 201,
    type: SignUpResponseDto,
  })
  async signUp(@Body() signUpDto: SignUpDto): Promise<SignUpResponseDto> {
    return this.authService.signUp(signUpDto, Role.STUDENT);
  }

  @Post('verify-email')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Verify user email with 6-digit OTP',
    description:
      'Validates the 6-digit verification code received in email and marks the user account as verified.',
  })
  @ApiResponse({
    status: 200,
    description: 'Email verified successfully. User is now allowed to sign in.',
    type: MessageResponseDto,
  })
  @ApiResponse({
    status: 400,
    description: 'Invalid or expired verification code.',
  })
  async verifyEmail(
    @Body() verifyEmailDto: VerifyEmailDto,
  ): Promise<MessageResponseDto> {
    return this.authService.verifyEmail(verifyEmailDto);
  }

  @Post('resend-code')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Resend 6-digit verification code',
    description:
      'Generates and sends a fresh 6-digit verification code if the previous code expired.',
  })
  @ApiResponse({
    status: 200,
    description: 'New 6-digit verification code dispatched to email.',
    type: MessageResponseDto,
  })
  async resendCode(
    @Body() resendCodeDto: ResendCodeDto,
  ): Promise<MessageResponseDto> {
    return this.authService.resendCode(resendCodeDto);
  }

  @Post('signin')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Unified sign in to account',
    description:
      'Authenticates user credentials and returns a JWT Bearer access token containing role. Strictly requires email verification.',
  })
  @ApiResponse({
    status: 200,
    description: 'Successfully authenticated. Returns JWT access token and user profile.',
    type: SignInResponseDto,
  })
  @ApiResponse({
    status: 401,
    description: 'Invalid email or password.',
  })
  @ApiResponse({
    status: 403,
    description: 'Forbidden: Email not verified yet.',
  })
  async signIn(
    @Body() signInDto: SignInDto,
    @Res({ passthrough: true }) res: Response,
  ): Promise<SignInResponseDto> {
    const result = await this.authService.signIn(signInDto);
    res.cookie(REFRESH_COOKIE_NAME, result.refreshToken, getRefreshCookieOptions());
    return {
      accessToken: result.accessToken,
      user: result.user,
    };
  }

  @Post('refresh')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Refresh access token using httpOnly refreshToken cookie',
    description:
      'Validates the refresh token stored in httpOnly cookie and issues a new access token and rotated refresh token cookie.',
  })
  @ApiResponse({
    status: 200,
    description: 'Tokens refreshed successfully.',
    type: SignInResponseDto,
  })
  @ApiResponse({
    status: 401,
    description: 'Invalid, expired, or missing refresh token.',
  })
  async refresh(
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ): Promise<SignInResponseDto> {
    const refreshToken = (req.cookies as Record<string, string> | undefined)?.[REFRESH_COOKIE_NAME];
    const result = await this.authService.refreshTokens(refreshToken);
    res.cookie(REFRESH_COOKIE_NAME, result.refreshToken, getRefreshCookieOptions());
    return {
      accessToken: result.accessToken,
      user: result.user,
    };
  }

  @Post('logout')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Log out current session',
    description: 'Clears the refreshToken httpOnly cookie.',
  })
  @ApiResponse({
    status: 200,
    description: 'Logged out successfully.',
    type: MessageResponseDto,
  })
  logout(@Res({ passthrough: true }) res: Response): MessageResponseDto {
    const { maxAge: _maxAge, ...clearOptions } = getRefreshCookieOptions();
    res.clearCookie(REFRESH_COOKIE_NAME, clearOptions);
    return { message: 'Logged out successfully.' };
  }

  @UseGuards(JwtAuthGuard)
  @Get('me')
  @HttpCode(HttpStatus.OK)
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({
    summary: 'Get current user profile',
    description:
      'Returns the profile details of the currently authenticated user based on the Bearer JWT token.',
  })
  @ApiResponse({
    status: 200,
    description: 'Profile of the authenticated user.',
    type: UserProfileDto,
  })
  @ApiResponse({
    status: 401,
    description: 'Unauthorized: Missing, invalid, or expired JWT Bearer token.',
  })
  getMe(@CurrentUser() user: SanitizedUser): SanitizedUser {
    return user;
  }

  @UseGuards(JwtAuthGuard)
  @Post('set-password')
  @HttpCode(HttpStatus.OK)
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({
    summary: 'Set or update local password for authenticated account',
    description:
      'Allows users (including those registered via Google) to establish or change a password to enable both Google and password logins for the exact same account.',
  })
  @ApiResponse({
    status: 200,
    description: 'Password set successfully.',
    type: MessageResponseDto,
  })
  @ApiResponse({
    status: 401,
    description: 'Unauthorized.',
  })
  async setPassword(
    @CurrentUser() user: SanitizedUser,
    @Body() setPasswordDto: SetPasswordDto,
  ): Promise<MessageResponseDto> {
    return this.authService.setPassword(user.id, setPasswordDto.password);
  }

  @Post('forgot-password')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Request a 6-digit password reset code',
    description:
      'Generates and emails a 6-digit numeric OTP valid for 15 minutes if a verified account exists for the given email. Always returns a generic success message to prevent account enumeration.',
  })
  @ApiResponse({
    status: 200,
    description: 'Password reset request processed.',
    type: MessageResponseDto,
  })
  @ApiResponse({
    status: 400,
    description: 'Validation failed (e.g. invalid email address).',
  })
  async forgotPassword(
    @Body() forgotPasswordDto: ForgotPasswordDto,
  ): Promise<MessageResponseDto> {
    return this.authService.forgotPassword(forgotPasswordDto);
  }

  @Post('verify-reset-code')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Verify 6-digit password reset OTP',
    description:
      'Validates that the 6-digit password reset code is valid and not expired without consuming it, allowing multi-step password reset UIs.',
  })
  @ApiResponse({
    status: 200,
    description: 'Password reset code is valid.',
    type: MessageResponseDto,
  })
  @ApiResponse({
    status: 400,
    description: 'Invalid or expired password reset code.',
  })
  async verifyResetCode(
    @Body() verifyResetCodeDto: VerifyResetCodeDto,
  ): Promise<MessageResponseDto> {
    return this.authService.verifyResetCode(verifyResetCodeDto);
  }

  @Post('reset-password')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Reset account password using 6-digit OTP',
    description:
      'Validates the 6-digit password reset code, updates the account password, and invalidates the reset code.',
  })
  @ApiResponse({
    status: 200,
    description: 'Password reset successfully.',
    type: MessageResponseDto,
  })
  @ApiResponse({
    status: 400,
    description: 'Invalid/expired reset code or weak password.',
  })
  async resetPassword(
    @Body() resetPasswordDto: ResetPasswordDto,
  ): Promise<MessageResponseDto> {
    return this.authService.resetPassword(resetPasswordDto);
  }
}
