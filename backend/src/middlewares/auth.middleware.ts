import type { NextFunction, Request, RequestHandler, Response } from 'express';
import jwt from 'jsonwebtoken';
import { EnvConfig } from '../config/env.js';
import type { AuthTokenPayload } from '../types/auth.type.js';
import { ForbiddenError, UnauthorizedError } from '../utils/error-classes.util.js';

export class AuthMiddleware {
  private static readonly revokedTokens: Map<string, number> = new Map();

  private readonly jwtSecret: string;

  public constructor() {
    this.jwtSecret = EnvConfig.getInstance().values.JWT_SECRET;
  }

  private static pruneRevokedTokens(): void {
    const now = Date.now();
    for (const [token, expiresAtMs] of AuthMiddleware.revokedTokens.entries()) {
      if (expiresAtMs <= now) {
        AuthMiddleware.revokedTokens.delete(token);
      }
    }
  }

  public static revokeToken(token: string): void {
    AuthMiddleware.pruneRevokedTokens();
    const decoded = jwt.decode(token);
    const expMs =
      typeof decoded === 'object' &&
      decoded !== null &&
      typeof decoded.exp === 'number'
        ? decoded.exp * 1000
        : Date.now() + 7 * 24 * 60 * 60 * 1000;
    AuthMiddleware.revokedTokens.set(token, expMs);
  }

  public static isTokenRevoked(token: string): boolean {
    const expiresAtMs = AuthMiddleware.revokedTokens.get(token);
    if (expiresAtMs === undefined) {
      return false;
    }
    if (expiresAtMs <= Date.now()) {
      AuthMiddleware.revokedTokens.delete(token);
      return false;
    }
    return true;
  }

  public static clearRevokedTokens(): void {
    AuthMiddleware.revokedTokens.clear();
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
    if (AuthMiddleware.isTokenRevoked(token)) {
      throw new UnauthorizedError('Session has been logged out.');
    }

    const decoded = jwt.verify(token, this.jwtSecret);
    if (
      typeof decoded !== 'object' ||
      decoded === null ||
      typeof decoded.userId !== 'string' ||
      typeof decoded.username !== 'string' ||
      typeof decoded.email !== 'string' ||
      (decoded.role !== 'USER' && decoded.role !== 'ADMIN')
    ) {
      throw new UnauthorizedError('Invalid authentication token.');
    }

    return {
      userId: decoded.userId,
      username: decoded.username,
      email: decoded.email,
      role: decoded.role,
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
