import type { NextFunction, Request, RequestHandler, Response } from 'express';
import { TooManyRequestsError } from '../utils/error-classes.util.js';

interface RateLimitBucket {
  count: number;
  resetAt: number;
}

export interface RateLimitOptions {
  windowMs: number;
  maxRequests: number;
  message: string;
  keyGenerator?: (req: Request) => string;
  recordOnSuccessOnly?: boolean;
}

export class RateLimiterMiddleware {
  public static readonly EMAIL_VERIFICATION_WINDOW_SECONDS = 180;
  private static readonly sharedEmailBuckets = new Map<string, RateLimitBucket>();

  private readonly buckets = new Map<string, RateLimitBucket>();

  public createLimiter(options: RateLimitOptions): RequestHandler {
    const store = this.buckets;

    return (req: Request, res: Response, next: NextFunction): void => {
      const now = Date.now();
      const key = options.keyGenerator ? options.keyGenerator(req) : req.ip ?? 'unknown';
      const existing = store.get(key);

      if (existing && existing.resetAt <= now) {
        store.delete(key);
      }

      const active = store.get(key);
      if (active && active.count >= options.maxRequests) {
        const retryAfterSeconds = Math.max(1, Math.ceil((active.resetAt - now) / 1000));
        next(new TooManyRequestsError(options.message, retryAfterSeconds));
        return;
      }

      const recordHit = (): void => {
        const currentTime = Date.now();
        const current = store.get(key);
        if (!current || current.resetAt <= currentTime) {
          store.set(key, {
            count: 1,
            resetAt: currentTime + options.windowMs,
          });
        } else {
          current.count += 1;
        }
      };

      if (options.recordOnSuccessOnly) {
        res.on('finish', () => {
          if (res.statusCode >= 200 && res.statusCode < 400) {
            recordHit();
          }
        });
      } else {
        recordHit();
      }

      next();
    };
  }

  public apiLimiter(): RequestHandler {
    return this.createLimiter({
      windowMs: 60 * 1000,
      maxRequests: 120,
      message: 'Too many requests. Please try again shortly.',
    });
  }

  public emailVerificationLimiter(message: string): RequestHandler {
    const windowMs = RateLimiterMiddleware.EMAIL_VERIFICATION_WINDOW_SECONDS * 1000;

    return (req: Request, res: Response, next: NextFunction): void => {
      const bodyEmail =
        typeof req.body === 'object' &&
        req.body !== null &&
        typeof (req.body as Record<string, unknown>).email === 'string'
          ? String((req.body as Record<string, unknown>).email).trim().toLowerCase()
          : '';
      const key = bodyEmail || req.user?.email.toLowerCase() || req.ip || 'unknown';
      const now = Date.now();
      const existing = RateLimiterMiddleware.sharedEmailBuckets.get(key);

      if (existing && existing.resetAt > now) {
        const retryAfterSeconds = Math.max(1, Math.ceil((existing.resetAt - now) / 1000));
        next(new TooManyRequestsError(message, retryAfterSeconds));
        return;
      }

      res.on('finish', () => {
        if (res.statusCode >= 200 && res.statusCode < 400) {
          RateLimiterMiddleware.sharedEmailBuckets.set(key, {
            count: 1,
            resetAt: Date.now() + windowMs,
          });
        }
      });

      next();
    };
  }

  public static recordEmailVerificationSent(email: string): void {
    const normalizedEmail = email.trim().toLowerCase();
    RateLimiterMiddleware.sharedEmailBuckets.set(normalizedEmail, {
      count: 1,
      resetAt: Date.now() + RateLimiterMiddleware.EMAIL_VERIFICATION_WINDOW_SECONDS * 1000,
    });
  }

  public static clearEmailVerificationBuckets(): void {
    RateLimiterMiddleware.sharedEmailBuckets.clear();
  }
}
