import type { NextFunction, Request, RequestHandler, Response } from 'express';
import jwt from 'jsonwebtoken';
import { EnvConfig } from '../config/env.js';
import type { AuthTokenPayload } from '../types/auth.type.js';
import { ForbiddenError, UnauthorizedError } from '../utils/error-classes.util.js';

export class AuthMiddleware {
  /**
   * Lightweight active-session registry (`sessionId -> expiresAtMs`).
   * On logout, the session entry is deleted immediately so the token can no longer authenticate.
   */
  private static readonly activeSessions: Map<string, number> = new Map();

  private readonly jwtSecret: string;

  public constructor() {
    this.jwtSecret = EnvConfig.getInstance().values.JWT_SECRET;
  }

  private static pruneExpiredSessions(): void {
    const now = Date.now();
    for (const [sid, expiresAtMs] of AuthMiddleware.activeSessions.entries()) {
      if (expiresAtMs <= now) {
        AuthMiddleware.activeSessions.delete(sid);
      }
    }
  }

  public static registerSession(sessionId: string, expiresAtMs: number): void {
    if (AuthMiddleware.activeSessions.size > 1000) {
      AuthMiddleware.pruneExpiredSessions();
    }
    AuthMiddleware.activeSessions.set(sessionId, expiresAtMs);
  }

  public static deleteSession(sessionId?: string): void {
    if (!sessionId) return;
    AuthMiddleware.activeSessions.delete(sessionId);
  }

  public static isSessionActive(sessionId: string): boolean {
    const expiresAtMs = AuthMiddleware.activeSessions.get(sessionId);
    if (expiresAtMs === undefined) {
      return false;
    }
    if (expiresAtMs <= Date.now()) {
      AuthMiddleware.activeSessions.delete(sessionId);
      return false;
    }
    return true;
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

  private verifyToken(token: string): AuthTokenPayload {
    const decoded = jwt.verify(token, this.jwtSecret);
    if (
      typeof decoded !== 'object' ||
      decoded === null ||
      typeof decoded.userId !== 'string' ||
      typeof decoded.username !== 'string' ||
      typeof decoded.email !== 'string' ||
      typeof decoded.sessionId !== 'string' ||
      (decoded.role !== 'USER' && decoded.role !== 'ADMIN')
    ) {
      throw new UnauthorizedError('Invalid authentication token.');
    }

    if (!AuthMiddleware.isSessionActive(decoded.sessionId)) {
      throw new UnauthorizedError('Session has been logged out.');
    }

    return {
      userId: decoded.userId,
      username: decoded.username,
      email: decoded.email,
      role: decoded.role,
      sessionId: decoded.sessionId,
    };
  }

  public authenticate(): RequestHandler {
    return (req: Request, res: Response, next: NextFunction): void => {
      res.setHeader('Cache-Control', 'no-store');
      try {
        const token = this.extractBearerToken(req);
        if (!token) {
          next(new UnauthorizedError('Authentication required.'));
          return;
        }
        req.user = this.verifyToken(token);
        next();
      } catch {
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
        req.user = this.verifyToken(token);
      } catch {
        // Ignore invalid optional tokens so public endpoints remain accessible.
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
