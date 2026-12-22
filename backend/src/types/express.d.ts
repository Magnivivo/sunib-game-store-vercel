import type { AuthTokenPayload } from './auth.type.js';

declare global {
  namespace Express {
    interface Request {
      user?: AuthTokenPayload;
      validatedQuery?: unknown;
      validatedParams?: unknown;
    }
  }
}

export {};
