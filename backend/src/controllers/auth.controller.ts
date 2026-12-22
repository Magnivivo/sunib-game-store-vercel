import type { Request, Response } from 'express';
import { AuthMiddleware } from '../middlewares/auth.middleware.js';
import { AuthService } from '../services/auth.service.js';
import type {
  EmailVerificationRequestPayload,
  LoginPayload,
  RegisterPayload,
  VerifyEmailPayload,
} from '../types/auth.type.js';
import { UnauthorizedError } from '../utils/error-classes.util.js';

export class AuthController {
  private readonly authService: AuthService;

  public constructor(authService: AuthService = new AuthService()) {
    this.authService = authService;
  }

  public register = async (req: Request, res: Response): Promise<void> => {
    const payload = req.body as RegisterPayload;
    const data = await this.authService.register(payload);

    res.status(201).json({
      success: true,
      message: `Account created. Verification code sent via Nodemailer to ${data.email}.`,
      data,
    });
  };

  public login = async (req: Request, res: Response): Promise<void> => {
    const payload = req.body as LoginPayload;
    const data = await this.authService.login(payload);

    res.status(200).json({
      success: true,
      message: 'Login successful',
      data,
    });
  };

  public logout = async (req: Request, res: Response): Promise<void> => {
    const token = AuthMiddleware.extractBearerTokenFromRequest(req);
    if (!token) {
      throw new UnauthorizedError('Authentication required.');
    }

    this.authService.logout(token);

    res.setHeader('Cache-Control', 'no-store');
    res.clearCookie('token');
    res.clearCookie('accessToken');
    res.clearCookie('session');
    res.clearCookie('connect.sid');

    res.status(200).json({
      success: true,
      message: 'Logged out successfully.',
      data: { loggedOut: true },
    });
  };

  public verifyEmail = async (req: Request, res: Response): Promise<void> => {
    if (!req.user) {
      throw new UnauthorizedError('Authentication required.');
    }
    const payload = req.body as VerifyEmailPayload;
    const data = await this.authService.verifyEmail(req.user.userId, payload);

    res.status(200).json({
      success: true,
      message: 'Email verified successfully.',
      data,
    });
  };

  public resendVerification = async (req: Request, res: Response): Promise<void> => {
    if (!req.user) {
      throw new UnauthorizedError('Authentication required.');
    }
    const payload = req.body as EmailVerificationRequestPayload;
    const data = await this.authService.resendVerificationCode(req.user.userId, payload);

    res.status(200).json({
      success: true,
      message: 'A new verification code has been sent via Nodemailer.',
      data,
    });
  };

  public sendVerificationEmail = async (req: Request, res: Response): Promise<void> => {
    if (!req.user) {
      throw new UnauthorizedError('Authentication required.');
    }
    const payload = req.body as EmailVerificationRequestPayload;
    const data = await this.authService.sendVerificationEmail(req.user.userId, payload);

    res.status(200).json({
      success: true,
      message: 'Verification email dispatched via Nodemailer.',
      data,
    });
  };
}
