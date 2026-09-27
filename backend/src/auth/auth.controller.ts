import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Post,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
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
} from './dto/index.js';
import { JwtAuthGuard } from './guards/jwt-auth.guard.js';
import { CurrentUser } from './decorators/current-user.decorator.js';
import type { SanitizedUser } from '../users/index.js';

@ApiTags('Authentication')
@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Post('signup')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({
    summary: 'Register a new user account',
    description:
      'Creates a new account with hashed password and generates a 6-digit numeric OTP sent via Resend for email verification.',
  })
  @ApiResponse({
    status: 201,
    description: 'Registration successful. 6-digit OTP code dispatched.',
    type: SignUpResponseDto,
  })
  @ApiResponse({
    status: 400,
    description: 'Validation failed (e.g. invalid email or password requirements not met).',
  })
  @ApiResponse({
    status: 409,
    description: 'Email already registered or username already taken.',
  })
  async signUp(@Body() signUpDto: SignUpDto): Promise<SignUpResponseDto> {
    return this.authService.signUp(signUpDto);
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
  @ApiResponse({
    status: 404,
    description: 'Account not found.',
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
  @ApiResponse({
    status: 400,
    description: 'Email is already verified.',
  })
  @ApiResponse({
    status: 404,
    description: 'No account found with this email.',
  })
  async resendCode(
    @Body() resendCodeDto: ResendCodeDto,
  ): Promise<MessageResponseDto> {
    return this.authService.resendCode(resendCodeDto);
  }

  @Post('signin')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Sign in to account',
    description:
      'Authenticates user credentials and returns a JWT Bearer access token. Strictly requires email verification.',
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
  async signIn(@Body() signInDto: SignInDto): Promise<SignInResponseDto> {
    return this.authService.signIn(signInDto);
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
}
