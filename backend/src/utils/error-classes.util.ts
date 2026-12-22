export class AppError extends Error {
  public readonly statusCode: number;
  public readonly isOperational: boolean;
  public readonly errors?: string[];
  public readonly retryAfterSeconds?: number;

  public constructor(
    message: string,
    statusCode: number,
    options?: {
      errors?: string[];
      retryAfterSeconds?: number;
      isOperational?: boolean;
    },
  ) {
    super(message);
    this.name = this.constructor.name;
    this.statusCode = statusCode;
    this.isOperational = options?.isOperational ?? true;
    if (options?.errors !== undefined) {
      this.errors = options.errors;
    }
    if (options?.retryAfterSeconds !== undefined) {
      this.retryAfterSeconds = options.retryAfterSeconds;
    }
    Error.captureStackTrace(this, this.constructor);
  }
}

export class BadRequestError extends AppError {
  public constructor(message = 'Bad request', errors?: string[]) {
    super(message, 400, errors !== undefined ? { errors } : undefined);
  }
}

export class UnauthorizedError extends AppError {
  public constructor(message = 'Authentication required.') {
    super(message, 401);
  }
}

export class ForbiddenError extends AppError {
  public constructor(message = 'Forbidden.') {
    super(message, 403);
  }
}

export class NotFoundError extends AppError {
  public constructor(message = 'Resource not found.') {
    super(message, 404);
  }
}

export class ConflictError extends AppError {
  public constructor(message = 'Resource conflict.') {
    super(message, 409);
  }
}

export class TooManyRequestsError extends AppError {
  public constructor(message: string, retryAfterSeconds: number) {
    super(message, 429, { retryAfterSeconds });
  }
}

export class InternalServerError extends AppError {
  public constructor(message = 'Internal server error.') {
    super(message, 500, { isOperational: false });
  }
}
