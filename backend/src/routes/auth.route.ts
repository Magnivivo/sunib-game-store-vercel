import { Router } from 'express';
import { AuthController } from '../controllers/auth.controller.js';
import { AuthMiddleware } from '../middlewares/auth.middleware.js';
import { RateLimiterMiddleware } from '../middlewares/rate-limiter.middleware.js';
import { ValidatorMiddleware } from '../middlewares/validator.middleware.js';
import { AsyncHandler } from '../utils/async-handler.util.js';
import { ValidationSchemas } from '../utils/validation.util.js';

export class AuthRoutes {
  private readonly router: Router;
  private readonly authController: AuthController;
  private readonly authMiddleware: AuthMiddleware;
  private readonly rateLimiter: RateLimiterMiddleware;

  public constructor(
    authController: AuthController = new AuthController(),
    authMiddleware: AuthMiddleware = new AuthMiddleware(),
    rateLimiter: RateLimiterMiddleware = new RateLimiterMiddleware(),
  ) {
    this.router = Router();
    this.authController = authController;
    this.authMiddleware = authMiddleware;
    this.rateLimiter = rateLimiter;
    this.initializeRoutes();
  }

  private initializeRoutes(): void {
    this.router.post(
      '/register',
      ValidatorMiddleware.validateBody(ValidationSchemas.registerSchema),
      AsyncHandler.wrap(this.authController.register),
    );

    this.router.post(
      '/login',
      ValidatorMiddleware.validateBody(ValidationSchemas.loginSchema),
      AsyncHandler.wrap(this.authController.login),
    );

    this.router.post(
      '/logout',
      this.authMiddleware.authenticate({ requireVerified: false }),
      AsyncHandler.wrap(this.authController.logout),
    );

    this.router.post(
      '/verify-email',
      this.authMiddleware.authenticate({ requireVerified: false }),
      ValidatorMiddleware.validateBody(ValidationSchemas.verifyEmailSchema, {
        customMessage: 'Verification code is invalid or has expired.',
        includeErrorList: false,
      }),
      AsyncHandler.wrap(this.authController.verifyEmail),
    );

    this.router.post(
      '/resend-verification',
      this.authMiddleware.authenticate({ requireVerified: false }),
      ValidatorMiddleware.validateBody(ValidationSchemas.emailVerificationRequestSchema),
      this.rateLimiter.emailVerificationLimiter(
        'Please wait before requesting a new code. Only 1 request allowed every 3 minutes (180 seconds).',
      ),
      AsyncHandler.wrap(this.authController.resendVerification),
    );

    this.router.post(
      '/send-verification-email',
      this.authMiddleware.authenticate({ requireVerified: false }),
      ValidatorMiddleware.validateBody(ValidationSchemas.emailVerificationRequestSchema),
      this.rateLimiter.emailVerificationLimiter(
        'Rate limit exceeded. Only 1 verification email is allowed every 3 minutes (180 seconds).',
      ),
      AsyncHandler.wrap(this.authController.sendVerificationEmail),
    );
  }

  public getRouter(): Router {
    return this.router;
  }
}
