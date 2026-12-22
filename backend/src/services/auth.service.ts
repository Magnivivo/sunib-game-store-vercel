import crypto from 'node:crypto';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import type { SignOptions } from 'jsonwebtoken';
import nodemailer from 'nodemailer';
import type { Transporter } from 'nodemailer';
import { EnvConfig } from '../config/env.js';
import { RateLimiterMiddleware } from '../middlewares/rate-limiter.middleware.js';
import { AuthRepository } from '../repositories/auth.repository.js';
import type {
  AuthTokenPayload,
  EmailVerificationRequestPayload,
  LoginPayload,
  LoginResponseData,
  RegisterPayload,
  RegisterResponseData,
  ResendVerificationResponseData,
  SendVerificationEmailResponseData,
  VerifyEmailPayload,
  VerifyEmailResponseData,
} from '../types/auth.type.js';
import {
  BadRequestError,
  ConflictError,
  TooManyRequestsError,
  UnauthorizedError,
} from '../utils/error-classes.util.js';
import { EmailTemplateUtil } from '../utils/email-template.util.js';
import { Logger } from '../utils/logger.util.js';

export class AuthService {
  private static readonly OTP_TTL_SECONDS = 180;
  private static readonly SALT_ROUNDS = 10;

  private readonly authRepository: AuthRepository;
  private readonly transporter: Transporter;
  private readonly logger: Logger;
  private readonly envConfig: EnvConfig;

  public constructor(authRepository: AuthRepository = new AuthRepository()) {
    this.authRepository = authRepository;
    this.logger = Logger.getInstance();
    this.envConfig = EnvConfig.getInstance();
    this.transporter = this.createMailTransporter();
  }

  private createMailTransporter(): Transporter {
    const env = this.envConfig.values;
    if (this.envConfig.isSmtpConfigured) {
      return nodemailer.createTransport({
        host: env.SMTP_HOST,
        port: env.SMTP_PORT,
        secure: env.SMTP_SECURE,
        auth: {
          user: env.SMTP_USER,
          pass: env.SMTP_PASS,
        },
      });
    }

    // Fallback JSON transport so Nodemailer works cleanly in local dev without SMTP creds
    return nodemailer.createTransport({
      jsonTransport: true,
    });
  }

  private generateUserId(): string {
    return `usr_${crypto.randomBytes(6).toString('hex')}`;
  }

  private generateOtpCode(): string {
    return String(crypto.randomInt(100000, 1000000));
  }

  private async signAccessToken(payload: Omit<AuthTokenPayload, 'sessionId'>): Promise<string> {
    const env = this.envConfig.values;
    const sessionId = crypto.randomUUID();
    const options: SignOptions = {
      expiresIn: env.JWT_EXPIRES_IN as NonNullable<SignOptions['expiresIn']>,
    };
    const token = jwt.sign({ ...payload, sessionId }, env.JWT_SECRET, options);
    const decoded = jwt.decode(token);
    const expMs =
      typeof decoded === 'object' && decoded !== null && typeof decoded.exp === 'number'
        ? decoded.exp * 1000
        : Date.now() + 7 * 24 * 60 * 60 * 1000;
    await this.authRepository.createSession(sessionId, payload.userId, new Date(expMs), false);
    return token;
  }

  private parseSenderFromHeader(rawFrom: string): { name: string; email: string } {
    const match = /^(.*?)<([^>]+)>$/.exec(rawFrom.trim());
    if (match) {
      const rawName = (match[1] ?? '').trim().replace(/^"|"$/g, '');
      const rawEmail = (match[2] ?? '').trim();
      return {
        name: rawName || 'Sunib Game Store',
        email: rawEmail || 'no-reply@sunibgamestore.com',
      };
    }
    return {
      name: 'Sunib Game Store',
      email: rawFrom.trim() || 'no-reply@sunibgamestore.com',
    };
  }

  private async dispatchViaBrevoHttpsApi(
    email: string,
    subject: string,
    html: string,
    text: string,
  ): Promise<void> {
    const env = this.envConfig.values;
    const sender = this.parseSenderFromHeader(env.SMTP_FROM);
    const response = await fetch('https://api.brevo.com/v3/smtp/email', {
      method: 'POST',
      headers: {
        'api-key': env.BREVO_API_KEY.trim(),
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify({
        sender,
        to: [{ email }],
        subject,
        htmlContent: html,
        textContent: text,
      }),
    });

    if (!response.ok) {
      const errText = await response.text().catch(() => '');
      throw new Error(`Brevo HTTPS API error (${response.status}): ${errText}`);
    }
  }

  private async dispatchVerificationEmail(email: string, otpCode: string): Promise<void> {
    const env = this.envConfig.values;
    const template = EmailTemplateUtil.buildVerificationEmail(otpCode);

    // Prefer Brevo HTTPS REST API over port 443 when BREVO_API_KEY is configured (ideal for Edge/Wasmer)
    if (this.envConfig.isBrevoApiConfigured) {
      await this.dispatchViaBrevoHttpsApi(email, template.subject, template.html, template.text);
      return;
    }

    const mailInfo = await this.transporter.sendMail({
      from: env.SMTP_FROM,
      to: email,
      subject: template.subject,
      text: template.text,
      html: template.html,
      attachments: template.attachments,
    });

    if (!this.envConfig.isSmtpConfigured) {
      this.logger.info('Nodemailer (dev jsonTransport) dispatched verification OTP', {
        email,
        otpCode,
        messageId: mailInfo.messageId,
      });
    }
  }

  private async assertNotRateLimited(email: string, errorMessage: string): Promise<void> {
    const latest = await this.authRepository.findLatestVerificationByEmail(email);
    if (!latest) {
      return;
    }

    const elapsedSeconds = Math.floor((Date.now() - latest.last_sent_at.getTime()) / 1000);
    if (elapsedSeconds < AuthService.OTP_TTL_SECONDS) {
      const retryAfterSeconds = Math.max(1, AuthService.OTP_TTL_SECONDS - elapsedSeconds);
      throw new TooManyRequestsError(errorMessage, retryAfterSeconds);
    }
  }

  private buildFullName(firstName: string, lastName: string, surname: string): string {
    const parts = [firstName.trim(), lastName.trim()];
    if (surname.trim().toLowerCase() !== lastName.trim().toLowerCase()) {
      parts.push(surname.trim());
    }
    return parts.filter((part) => part.length > 0).join(' ').slice(0, 150);
  }

  public async register(payload: RegisterPayload): Promise<RegisterResponseData> {
    const normalizedEmail = payload.email.trim().toLowerCase();
    const exists = await this.authRepository.existsByUsernameOrEmail(
      payload.username,
      normalizedEmail,
    );
    if (exists) {
      throw new ConflictError('Email or username is already registered.');
    }

    const passwordHash = await bcrypt.hash(payload.password, AuthService.SALT_ROUNDS);
    const userId = this.generateUserId();
    const otpCode = this.generateOtpCode();
    const fullName = this.buildFullName(payload.firstName, payload.lastName, payload.surname);

    const createdUser = await this.authRepository.createUserWithVerification(
      {
        userId,
        username: payload.username,
        fullName,
        email: normalizedEmail,
        phone: payload.phone,
        country: payload.country,
        gender: payload.gender,
        dateOfBirth: payload.dateOfBirth,
        passwordHash,
      },
      otpCode,
      AuthService.OTP_TTL_SECONDS,
    );

    try {
      await this.dispatchVerificationEmail(createdUser.email, otpCode);
    } catch (error) {
      this.logger.warn('Failed to dispatch registration OTP email via SMTP', {
        email: createdUser.email,
        error: error instanceof Error ? error.message : String(error),
      });
    }

    RateLimiterMiddleware.recordEmailVerificationSent(createdUser.email);

    const accessToken = await this.signAccessToken({
      userId: createdUser.user_id,
      username: createdUser.username,
      email: createdUser.email,
      role: createdUser.role,
    });

    return {
      accessToken,
      userId: createdUser.user_id,
      username: createdUser.username,
      email: createdUser.email,
      role: createdUser.role,
      isVerified: createdUser.is_verified,
      cooldownSeconds: AuthService.OTP_TTL_SECONDS,
      expiresInSeconds: AuthService.OTP_TTL_SECONDS,
    };
  }

  public async login(payload: LoginPayload): Promise<LoginResponseData> {
    const user = await this.authRepository.findByIdentifier(payload.identifier);
    if (!user) {
      throw new UnauthorizedError('Invalid username/email or password.');
    }

    const isPasswordMatch = await bcrypt.compare(payload.password, user.password_hash);
    if (!isPasswordMatch) {
      throw new UnauthorizedError('Invalid username/email or password.');
    }

    // Forced per-session 2FA: reset verification on every new login and dispatch a fresh 6-digit OTP
    await this.authRepository.resetVerificationStatus(user.user_id);
    const otpCode = this.generateOtpCode();
    await this.authRepository.createVerificationCode(
      user.user_id,
      user.email,
      otpCode,
      AuthService.OTP_TTL_SECONDS,
    );

    try {
      await this.dispatchVerificationEmail(user.email, otpCode);
    } catch (error) {
      this.logger.warn('Failed to dispatch login 2FA OTP email via SMTP', {
        email: user.email,
        error: error instanceof Error ? error.message : String(error),
      });
    }

    RateLimiterMiddleware.recordEmailVerificationSent(user.email);

    const accessToken = await this.signAccessToken({
      userId: user.user_id,
      username: user.username,
      email: user.email,
      role: user.role,
    });

    return {
      accessToken,
      requiresVerification: true,
      cooldownSeconds: AuthService.OTP_TTL_SECONDS,
      expiresInSeconds: AuthService.OTP_TTL_SECONDS,
      user: {
        userId: user.user_id,
        username: user.username,
        email: user.email,
        isVerified: false,
        role: user.role,
      },
    };
  }

  public async logout(userId: string, sessionId?: string): Promise<void> {
    // Delete the active session from Neon DB and reset per-session 2FA status
    if (sessionId) {
      await this.authRepository.deleteSession(sessionId);
    }
    await this.authRepository.resetVerificationStatus(userId);
  }

  public async verifyEmail(
    userId: string,
    payload: VerifyEmailPayload,
    sessionId?: string,
  ): Promise<VerifyEmailResponseData> {
    const user = await this.authRepository.findById(userId);
    if (!user || user.email.toLowerCase() !== payload.email.trim().toLowerCase()) {
      throw new BadRequestError('Verification code is invalid or has expired.');
    }

    const isVerified = await this.authRepository.verifyOtpAndMarkUserVerified(
      userId,
      payload.email.trim().toLowerCase(),
      payload.code.trim(),
    );

    if (!isVerified) {
      throw new BadRequestError('Verification code is invalid or has expired.');
    }

    if (sessionId) {
      await this.authRepository.markSessionVerified(sessionId);
    }
    return { isVerified: true };
  }

  public async resendVerificationCode(
    userId: string,
    payload: EmailVerificationRequestPayload,
  ): Promise<ResendVerificationResponseData> {
    const targetEmail = payload.email.trim().toLowerCase();
    const user = await this.authRepository.findById(userId);
    if (!user || user.email.toLowerCase() !== targetEmail) {
      throw new BadRequestError('Email does not match the authenticated account.');
    }

    await this.assertNotRateLimited(
      targetEmail,
      'Please wait before requesting a new code. Only 1 request allowed every 3 minutes (180 seconds).',
    );

    const otpCode = this.generateOtpCode();
    await this.authRepository.createVerificationCode(
      userId,
      targetEmail,
      otpCode,
      AuthService.OTP_TTL_SECONDS,
    );

    await this.dispatchVerificationEmail(targetEmail, otpCode);
    RateLimiterMiddleware.recordEmailVerificationSent(targetEmail);

    return {
      rateLimitSeconds: AuthService.OTP_TTL_SECONDS,
      cooldownSeconds: AuthService.OTP_TTL_SECONDS,
      expiresInSeconds: AuthService.OTP_TTL_SECONDS,
    };
  }

  public async sendVerificationEmail(
    userId: string,
    payload: EmailVerificationRequestPayload,
  ): Promise<SendVerificationEmailResponseData> {
    const targetEmail = payload.email.trim().toLowerCase();
    const user = await this.authRepository.findById(userId);
    if (!user || user.email.toLowerCase() !== targetEmail) {
      throw new BadRequestError('Email does not match the authenticated account.');
    }

    await this.assertNotRateLimited(
      targetEmail,
      'Rate limit exceeded. Only 1 verification email is allowed every 3 minutes (180 seconds).',
    );

    const otpCode = this.generateOtpCode();
    await this.authRepository.createVerificationCode(
      userId,
      targetEmail,
      otpCode,
      AuthService.OTP_TTL_SECONDS,
    );

    await this.dispatchVerificationEmail(targetEmail, otpCode);
    RateLimiterMiddleware.recordEmailVerificationSent(targetEmail);

    return {
      email: targetEmail,
      provider: 'nodemailer',
      rateLimitSeconds: AuthService.OTP_TTL_SECONDS,
      expiresInSeconds: AuthService.OTP_TTL_SECONDS,
    };
  }
}
