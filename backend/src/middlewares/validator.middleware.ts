import type { NextFunction, Request, RequestHandler, Response } from 'express';
import type { ZodType } from 'zod';
import { BadRequestError } from '../utils/error-classes.util.js';

export interface ValidateOptions {
  customMessage?: string;
  includeErrorList?: boolean;
  useFirstIssueAsMessage?: boolean;
}

export class ValidatorMiddleware {
  public static validateBody<T>(schema: ZodType<T>, options?: ValidateOptions): RequestHandler {
    return (req: Request, _res: Response, next: NextFunction): void => {
      const result = schema.safeParse(req.body);
      if (!result.success) {
        const messages = result.error.issues.map((issue) => issue.message);
        const primaryMessage = options?.useFirstIssueAsMessage
          ? (messages[0] ?? 'Validation failed')
          : (options?.customMessage ?? 'Validation failed');

        if (options?.includeErrorList === false) {
          next(new BadRequestError(primaryMessage));
          return;
        }
        next(new BadRequestError(primaryMessage, messages));
        return;
      }

      req.body = result.data;
      next();
    };
  }

  public static validateQuery<T>(schema: ZodType<T>, options?: ValidateOptions): RequestHandler {
    return (req: Request, _res: Response, next: NextFunction): void => {
      const result = schema.safeParse(req.query);
      if (!result.success) {
        const messages = result.error.issues.map((issue) => issue.message);
        const primaryMessage = options?.useFirstIssueAsMessage
          ? (messages[0] ?? 'Invalid query parameters.')
          : (options?.customMessage ?? 'Invalid query parameters.');

        if (options?.includeErrorList === false) {
          next(new BadRequestError(primaryMessage));
          return;
        }
        next(new BadRequestError(primaryMessage, messages));
        return;
      }

      req.validatedQuery = result.data;
      next();
    };
  }

  public static validateParams<T>(schema: ZodType<T>, options?: ValidateOptions): RequestHandler {
    return (req: Request, _res: Response, next: NextFunction): void => {
      const result = schema.safeParse(req.params);
      if (!result.success) {
        const messages = result.error.issues.map((issue) => issue.message);
        const primaryMessage = options?.useFirstIssueAsMessage
          ? (messages[0] ?? 'Invalid route parameters.')
          : (options?.customMessage ?? 'Invalid route parameters.');

        if (options?.includeErrorList === false) {
          next(new BadRequestError(primaryMessage));
          return;
        }
        next(new BadRequestError(primaryMessage, messages));
        return;
      }

      req.validatedParams = result.data;
      next();
    };
  }
}
