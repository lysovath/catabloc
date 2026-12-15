import {
  Injectable,
  InternalServerErrorException,
  Logger,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import crypto from 'node:crypto';
import { Resend } from 'resend';

@Injectable()
export class MailService {
  private readonly logger = new Logger(MailService.name);
  private resend: Resend | null = null;
  private readonly mailFrom: string;

  constructor(private readonly configService: ConfigService) {
    const apiKey = this.configService.get<string>('RESEND_API_KEY');
    this.mailFrom =
      this.configService.get<string>('MAIL_FROM') ||
      'Catabloc <noreply@catabloc.tech>';

    if (apiKey) {
      this.resend = new Resend(apiKey);
    }
  }

  generateOtp(): string {
    return crypto.randomInt(100000, 1000000).toString();
  }

  async sendVerificationOtp(
    email: string,
    username: string,
    otp: string,
  ): Promise<void> {
    if (!this.resend) {
      this.logger.error(
        'RESEND_API_KEY is not configured in environment variables',
      );
      throw new InternalServerErrorException(
        'Email service is not configured. Please set RESEND_API_KEY in your environment.',
      );
    }

    try {
      const { data, error } = await this.resend.emails.send({
        from: this.mailFrom,
        to: email,
        subject: `[Catabloc] Your verification code is ${otp}`,
        html: `
          <div style="font-family: Arial, sans-serif; max-width: 500px; margin: 0 auto; padding: 24px; border: 2px solid #000; border-radius: 12px; background-color: #ffffff;">
            <h1 style="color: #0c02dd; margin-top: 0;">CATABLOC</h1>
            <p style="font-size: 16px; color: #333;">Hey <strong>${username}</strong>,</p>
            <p style="font-size: 15px; color: #555;">Welcome to Catabloc! Please enter the 6-digit verification code below to verify your account and begin your arcade coding quest:</p>
            <div style="background-color: #f3f4f6; border: 2px dashed #0c02dd; border-radius: 8px; padding: 16px; text-align: center; margin: 24px 0;">
              <span style="font-size: 32px; font-weight: bold; letter-spacing: 6px; color: #0c02dd;">${otp}</span>
            </div>
            <p style="font-size: 13px; color: #888;">This code will expire in 15 minutes. If you did not register for Catabloc, you can safely ignore this email.</p>
          </div>
        `,
        text: `Welcome to Catabloc, ${username}!\n\nYour 6-digit verification code is: ${otp}\n\nThis code will expire in 15 minutes.`,
      });

      if (error) {
        this.logger.error(
          `Resend API error sending email to ${email}: ${JSON.stringify(error)}`,
        );
        throw new InternalServerErrorException(
          `Failed to send verification email: ${error.message}`,
        );
      }

      this.logger.log(
        `Verification email successfully sent to ${email} (ID: ${data?.id})`,
      );
    } catch (err) {
      if (err instanceof InternalServerErrorException) {
        throw err;
      }
      this.logger.error(`Error sending email to ${email}`, err);
      throw new InternalServerErrorException(
        'Failed to send verification email',
      );
    }
  }

  async sendAccountExistsNotification(
    email: string,
    username: string,
  ): Promise<void> {
    if (!this.resend) {
      this.logger.warn(
        'RESEND_API_KEY is not configured; skipping account exists notification email.',
      );
      return;
    }

    try {
      await this.resend.emails.send({
        from: this.mailFrom,
        to: email,
        subject: '[Catabloc] Notice: Attempted registration with your email',
        html: `
          <div style="font-family: Arial, sans-serif; max-width: 500px; margin: 0 auto; padding: 24px; border: 2px solid #000; border-radius: 12px; background-color: #ffffff;">
            <h1 style="color: #0c02dd; margin-top: 0;">CATABLOC</h1>
            <p style="font-size: 16px; color: #333;">Hey <strong>${username}</strong>,</p>
            <p style="font-size: 15px; color: #555;">Someone recently entered your email address to register an account on Catabloc.</p>
            <p style="font-size: 15px; color: #555;">Since you already have an active, verified Catabloc account, no new account was created and your existing account remains secure.</p>
            <p style="font-size: 14px; color: #333;">If this was you, you can sign in directly with your existing password. If this was not you, you can safely ignore this email.</p>
          </div>
        `,
        text: `Hey ${username},\n\nSomeone recently tried to register a Catabloc account with your email. Since you already have an active account, no action was taken.\n\nIf this was you, please sign in. If not, you can safely ignore this email.`,
      });
      this.logger.log(`Account exists notice sent to ${email}`);
    } catch (err) {
      this.logger.error(
        `Error sending account exists notification to ${email}`,
        err,
      );
    }
  }

  async sendPasswordResetOtp(
    email: string,
    username: string,
    otp: string,
  ): Promise<void> {
    if (!this.resend) {
      this.logger.error(
        'RESEND_API_KEY is not configured in environment variables',
      );
      throw new InternalServerErrorException(
        'Email service is not configured. Please set RESEND_API_KEY in your environment.',
      );
    }

    try {
      const { data, error } = await this.resend.emails.send({
        from: this.mailFrom,
        to: email,
        subject: `[Catabloc] Your password reset code is ${otp}`,
        html: `
          <div style="font-family: Arial, sans-serif; max-width: 500px; margin: 0 auto; padding: 24px; border: 2px solid #000; border-radius: 12px; background-color: #ffffff;">
            <h1 style="color: #0c02dd; margin-top: 0;">CATABLOC</h1>
            <p style="font-size: 16px; color: #333;">Hey <strong>${username}</strong>,</p>
            <p style="font-size: 15px; color: #555;">We received a request to reset your Catabloc password. Enter the 6-digit code below to set a new password:</p>
            <div style="background-color: #f3f4f6; border: 2px dashed #0c02dd; border-radius: 8px; padding: 16px; text-align: center; margin: 24px 0;">
              <span style="font-size: 32px; font-weight: bold; letter-spacing: 6px; color: #0c02dd;">${otp}</span>
            </div>
            <p style="font-size: 13px; color: #888;">This code will expire in 15 minutes. If you did not request a password reset, you can safely ignore this email and your password will remain unchanged.</p>
          </div>
        `,
        text: `Hey ${username},\n\nWe received a request to reset your Catabloc password.\n\nYour 6-digit password reset code is: ${otp}\n\nThis code will expire in 15 minutes. If you did not request a password reset, you can safely ignore this email.`,
      });

      if (error) {
        this.logger.error(
          `Resend API error sending password reset email to ${email}: ${JSON.stringify(error)}`,
        );
        throw new InternalServerErrorException(
          `Failed to send password reset email: ${error.message}`,
        );
      }

      this.logger.log(
        `Password reset email successfully sent to ${email} (ID: ${data?.id})`,
      );
    } catch (err) {
      if (err instanceof InternalServerErrorException) {
        throw err;
      }
      this.logger.error(`Error sending password reset email to ${email}`, err);
      throw new InternalServerErrorException(
        'Failed to send password reset email',
      );
    }
  }
}
