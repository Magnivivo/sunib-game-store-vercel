import type { NextFunction, Request, RequestHandler, Response } from 'express';
import jwt from 'jsonwebtoken';
import { EnvConfig } from '../config/env.js';
import { AuthRepository } from '../repositories/auth.repository.js';
import type { AuthTokenPayload } from '../types/auth.type.js';
import { ForbiddenError, UnauthorizedError } from '../utils/error-classes.util.js';

export interface AuthenticateOptions {
  /**
   * When true (default), enforces forced per-session 2FA verification.
   * Set false only for OTP verification, resend, logout, and GET /api/users/me.
   */
  requireVerified?: boolean;
}

export class AuthMiddleware {
  private readonly jwtSecret: string;
  private readonly authRepository: AuthRepository;

  public constructor(authRepository: AuthRepository = new AuthRepository()) {
    this.jwtSecret = EnvConfig.getInstance().values.JWT_SECRET;
    this.authRepository = authRepository;
  }

  public static extractBearerTokenFromRequest(req: Request): string | null {
    // Strictly authenticate via Authorization Bearer header only; never trust cookies.
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return null;
    }
    const token = authHeader.slice(7).trim();
    return token.length > 0 ? token : null;
  }

  private extractBearerToken(req: Request): string | null {
    return AuthMiddleware.extractBearerTokenFromRequest(req);
  }

  private async verifyToken(
    token: string,
    requireVerified: boolean,
  ): Promise<{ user: AuthTokenPayload; verified: boolean }> {
    let decoded: unknown;
    try {
      decoded = jwt.verify(token, this.jwtSecret);
    } catch {
      throw new UnauthorizedError('Authentication required.');
    }

    if (
      typeof decoded !== 'object' ||
      decoded === null ||
      typeof (decoded as Record<string, unknown>).userId !== 'string' ||
      typeof (decoded as Record<string, unknown>).username !== 'string' ||
      typeof (decoded as Record<string, unknown>).email !== 'string' ||
      typeof (decoded as Record<string, unknown>).sessionId !== 'string' ||
      ((decoded as Record<string, unknown>).role !== 'USER' &&
        (decoded as Record<string, unknown>).role !== 'ADMIN')
    ) {
      throw new UnauthorizedError('Invalid authentication token.');
    }

    const payload = decoded as {
      userId: string;
      username: string;
      email: string;
      role: 'USER' | 'ADMIN';
      sessionId: string;
    };

    const session = await this.authRepository.findActiveSession(payload.sessionId);
    if (!session || session.user_id !== payload.userId) {
      throw new UnauthorizedError('Session has been logged out.');
    }

    if (requireVerified && !session.is_verified) {
      throw new ForbiddenError('Email verification required for this session.');
    }

    return {
      user: {
        userId: payload.userId,
        username: payload.username,
        email: payload.email,
        role: payload.role,
        sessionId: payload.sessionId,
      },
      verified: Boolean(session.is_verified),
    };
  }

  public authenticate(options?: AuthenticateOptions): RequestHandler {
    const requireVerified = options?.requireVerified ?? true;

    return (req: Request, res: Response, next: NextFunction): void => {
      res.setHeader('Cache-Control', 'no-store');
      const token = this.extractBearerToken(req);
      if (!token) {
        next(new UnauthorizedError('Authentication required.'));
        return;
      }

      void this.verifyToken(token, requireVerified)
        .then(({ user }) => {
          req.user = user;
          next();
        })
        .catch((error: unknown) => {
          if (error instanceof ForbiddenError || error instanceof UnauthorizedError) {
            next(error);
            return;
          }
          next(new UnauthorizedError('Authentication required.'));
        });
    };
  }

  public optionalAuthenticate(): RequestHandler {
    return (req: Request, _res: Response, next: NextFunction): void => {
      const token = this.extractBearerToken(req);
      if (!token) {
        next();
        return;
      }

      void this.verifyToken(token, true)
        .then(({ user }) => {
          req.user = user;
          next();
        })
        .catch(() => {
          // Ignore invalid or unverified optional tokens so public endpoints remain accessible.
          next();
        });
    };
  }

  public requireAdmin(customMessage = 'Admin access required.'): RequestHandler {
    return (req: Request, _res: Response, next: NextFunction): void => {
      if (!req.user) {
        next(new UnauthorizedError('Authentication required.'));
        return;
      }
      if (req.user.role !== 'ADMIN') {
        next(new ForbiddenError(customMessage));
        return;
      }
      next();
    };
  }
}
