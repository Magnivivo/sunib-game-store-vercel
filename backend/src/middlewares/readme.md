# Middlewares

Express middleware classes following the `kebab-case.middleware.ts` naming convention.

## Files

- `auth.middleware.ts` (`AuthMiddleware`): JWT Bearer token verification (`authenticate`), optional auth (`optionalAuthenticate`), and admin role guard (`requireAdmin`).
- `error-handler.middleware.ts` (`ErrorHandlerMiddleware`): Global error envelope formatter and 404 route handler.
- `rate-limiter.middleware.ts` (`RateLimiterMiddleware`): General API rate limiting and strict 180-second (3-minute) OTP verification email rate limiting.
- `validator.middleware.ts` (`ValidatorMiddleware`): Zod schema validation for request bodies, query parameters, and route parameters.

## Adding a New Middleware

1. Create `src/middlewares/<name>.middleware.ts`.
2. Wrap the middleware logic inside an exported `PascalCase` class.
3. Return standard Express `RequestHandler` or `ErrorRequestHandler` methods.
