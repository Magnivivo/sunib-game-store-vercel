import type { NextFunction, Request, RequestHandler, Response } from 'express';
import jwt from 'jsonwebtoken';
import { EnvConfig } from '../config/env.js';
import type { AuthTokenPayload } from '../types/auth.type.js';
import { ForbiddenError, UnauthorizedError } from '../utils/error-classes.util.js';

export class AuthMiddleware {
  private readonly jwtSecret: string;

  public constructor() {
    this.jwtSecret = EnvConfig.getInstance().values.JWT_SECRET;
  }

  private extractBearerToken(req: Request): string | null {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return null;
    }
    const token = authHeader.slice(7).trim();
    return token.length > 0 ? token : null;
  }

  private verifyToken(token: string): AuthTokenPayload {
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
    return (req: Request, _res: Response, next: NextFunction): void => {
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
