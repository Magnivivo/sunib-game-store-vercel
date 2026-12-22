# Controllers

Express HTTP handler classes following the `kebab-case.controller.ts` naming convention. Controllers translate HTTP requests into service calls and format exact JSON response envelopes and status codes.

## Files

- `admin.controller.ts` (`AdminController`)
- `auth.controller.ts` (`AuthController`)
- `game.controller.ts` (`GameController`)
- `health.controller.ts` (`HealthController`)
- `library.controller.ts` (`LibraryController`)
- `order.controller.ts` (`OrderController`)
- `publisher.controller.ts` (`PublisherController`)
- `review.controller.ts` (`ReviewController`)
- `user-detail.controller.ts` (`UserDetailController`)
- `wishlist.controller.ts` (`WishlistController`)

## Adding a New Controller

1. Create `src/controllers/<feature>.controller.ts`.
2. Wrap handlers inside an exported `PascalCase` class accepting its service via constructor DI.
3. Export the class from `src/controllers/index.ts`.
