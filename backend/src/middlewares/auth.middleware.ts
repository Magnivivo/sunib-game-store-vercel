import type { NextFunction, Request, RequestHandler, Response } from 'express';
import jwt from 'jsonwebtoken';
import { EnvConfig } from '../config/env.js';
import type { AuthTokenPayload } from '../types/auth.type.js';
import { ForbiddenError, UnauthorizedError } from '../utils/error-classes.util.js';

interface ActiveSessionRecord {
  expiresAtMs: number;
  verified: boolean;
}

export interface AuthenticateOptions {
  /**
   * When true (default), enforces forced per-session 2FA verification.
   * Set false only for OTP verification, resend, logout, and GET /api/users/me.
   */
  requireVerified?: boolean;
}

export class AuthMiddleware {
  /**
   * Lightweight active-session registry (`sessionId -> { expiresAtMs, verified }`).
   * On logout, the session entry is deleted immediately so the token can no longer authenticate.
   */
  private static readonly activeSessions: Map<string, ActiveSessionRecord> = new Map();

  private readonly jwtSecret: string;

  public constructor() {
    this.jwtSecret = EnvConfig.getInstance().values.JWT_SECRET;
  }

  private static pruneExpiredSessions(): void {
    const now = Date.now();
    for (const [sid, session] of AuthMiddleware.activeSessions.entries()) {
      if (session.expiresAtMs <= now) {
        AuthMiddleware.activeSessions.delete(sid);
      }
    }
  }

  public static registerSession(
    sessionId: string,
    expiresAtMs: number,
    verified = false,
  ): void {
    if (AuthMiddleware.activeSessions.size > 1000) {
      AuthMiddleware.pruneExpiredSessions();
    }
    AuthMiddleware.activeSessions.set(sessionId, { expiresAtMs, verified });
  }

  public static markSessionVerified(sessionId?: string): void {
    if (!sessionId) return;
    const existing = AuthMiddleware.activeSessions.get(sessionId);
    if (existing) {
      existing.verified = true;
    }
  }

  public static deleteSession(sessionId?: string): void {
    if (!sessionId) return;
    AuthMiddleware.activeSessions.delete(sessionId);
  }

  public static getActiveSession(sessionId: string): ActiveSessionRecord | null {
    const session = AuthMiddleware.activeSessions.get(sessionId);
    if (!session) {
      return null;
    }
    if (session.expiresAtMs <= Date.now()) {
      AuthMiddleware.activeSessions.delete(sessionId);
      return null;
    }
    return session;
  }

  public static isSessionActive(sessionId: string): boolean {
    return AuthMiddleware.getActiveSession(sessionId) !== null;
  }

  public static clearAllSessions(): void {
    AuthMiddleware.activeSessions.clear();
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

  private verifyToken(
    token: string,
    requireVerified: boolean,
  ): { user: AuthTokenPayload; verified: boolean } {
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

    const session = AuthMiddleware.getActiveSession(payload.sessionId);
    if (!session) {
      throw new UnauthorizedError('Session has been logged out.');
    }

    if (requireVerified && !session.verified) {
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
      verified: session.verified,
    };
  }

  public authenticate(options?: AuthenticateOptions): RequestHandler {
    const requireVerified = options?.requireVerified ?? true;

    return (req: Request, res: Response, next: NextFunction): void => {
      res.setHeader('Cache-Control', 'no-store');
      try {
        const token = this.extractBearerToken(req);
        if (!token) {
          next(new UnauthorizedError('Authentication required.'));
          return;
        }
        const { user } = this.verifyToken(token, requireVerified);
        req.user = user;
        next();
      } catch (error) {
        if (error instanceof ForbiddenError || error instanceof UnauthorizedError) {
          next(error);
          return;
        }
        next(new UnauthorizedError('Authentication required.'));
      }
    };
  }

  public optionalAuthenticate(): RequestHandler {
    return (req: Request, _res: Response, next: NextFunction): void => {
      const token = this.extractBearerToken(req);
      if (!token) {
        next();
        return;
      }

      try {
        // Only attach req.user on public endpoints if the session has completed 2FA
        const { user } = this.verifyToken(token, true);
        req.user = user;
      } catch {
        // Ignore invalid or unverified optional tokens so public endpoints remain accessible.
      }
      next();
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
