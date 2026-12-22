# Services

Domain business logic classes following the `kebab-case.service.ts` naming convention. Services never access Express `req`/`res` objects or write raw SQL directly.

## Files

- `admin.service.ts` (`AdminService`): Admin game and publisher management logic.
- `auth.service.ts` (`AuthService`): Password hashing (`bcryptjs`), JWT signing, and Nodemailer 6-digit OTP email verification with strict 180-second rate limiting.
- `game.service.ts` (`GameService`): Catalog browsing, featured hero game, and game detail formatting.
- `library.service.ts` (`LibraryService`): Owned games list and owned game dashboard details.
- `order.service.ts` (`OrderService`): Checkout pricing summary (`platformFee: 0`), transactional checkout execution, and order history.
- `publisher.service.ts` (`PublisherService`): Studio spotlight list and publisher profile details.
- `review.service.ts` (`ReviewService`): Community review aggregation and single-review-per-user enforcement.
- `user-detail.service.ts` (`UserDetailService`): User profile details and read-only email enforcement during updates.
- `wishlist.service.ts` (`WishlistService`): Wishlist subtotal computation and duplicate/ownership prevention.

## Adding a New Service

1. Create `src/services/<feature>.service.ts`.
2. Wrap domain logic inside an exported `PascalCase` class accepting its repository via constructor DI.
3. Export the class from `src/services/index.ts`.
