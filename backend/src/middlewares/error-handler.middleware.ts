import type { NextFunction, Request, Response } from 'express';
import { AppError } from '../utils/error-classes.util.js';
import { Logger } from '../utils/logger.util.js';

interface PgErrorLike {
  code?: string;
  detail?: string;
  constraint?: string;
}

export class ErrorHandlerMiddleware {
  private readonly logger: Logger;

  public constructor() {
    this.logger = Logger.getInstance();
  }

  public notFound = (req: Request, res: Response): void => {
    res.status(404).json({
      success: false,
      message: `Route ${req.method} ${req.originalUrl} not found.`,
    });
  };

  public handle = (
    err: unknown,
    req: Request,
    res: Response,
    _next: NextFunction,
  ): void => {
    if (err instanceof AppError) {
      const payload: Record<string, unknown> = {
        success: false,
        message: err.message,
      };
      if (err.errors && err.errors.length > 0) {
        payload.errors = err.errors;
      }
      if (err.retryAfterSeconds !== undefined) {
        payload.retryAfterSeconds = err.retryAfterSeconds;
        res.setHeader('Retry-After', String(err.retryAfterSeconds));
      }

      res.status(err.statusCode).json(payload);
      return;
    }

    // Handle invalid JSON payload from express.json()
    if (err instanceof SyntaxError && 'status' in err && (err as { status?: number }).status === 400) {
      res.status(400).json({
        success: false,
        message: 'Malformed JSON request body.',
      });
      return;
    }

    // Handle PostgreSQL constraint errors as fallback
    const pgError = err as PgErrorLike | null;
    if (pgError && typeof pgError === 'object' && typeof pgError.code === 'string') {
      if (pgError.code === '23505') {
        res.status(409).json({
          success: false,
          message: 'A record with the provided unique value already exists.',
        });
        return;
      }
      if (pgError.code === '23503') {
        res.status(400).json({
          success: false,
          message: 'Referenced resource does not exist.',
        });
        return;
      }
      if (pgError.code === '22P02') {
        res.status(400).json({
          success: false,
          message: 'Invalid input syntax.',
        });
        return;
      }
      if (pgError.code === 'P0001') {
        res.status(400).json({
          success: false,
          message: err instanceof Error ? err.message : 'Database rule violation.',
        });
        return;
      }
    }

    this.logger.error('Unhandled error', {
      method: req.method,
      path: req.originalUrl,
      error: err instanceof Error ? err.message : String(err),
      stack: err instanceof Error ? err.stack : undefined,
    });

    res.status(500).json({
      success: false,
      message: 'Internal server error.',
    });
  };
}
