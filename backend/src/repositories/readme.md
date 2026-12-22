# Repositories

Raw PostgreSQL (`pg.Pool`) data access classes following the `kebab-case.repository.ts` naming convention. No ORM is used; every query uses parameterized SQL (`$1, $2, ...`) and explicit `BEGIN` / `COMMIT` / `ROLLBACK` transactions where required.

## Files

- `admin.repository.ts` (`AdminRepository`): Transactional game + system requirements creation/update, game deletion, and publisher creation.
- `auth.repository.ts` (`AuthRepository`): User registration, login lookup, and 6-digit OTP email verification lifecycle.
- `game.repository.ts` (`GameRepository`): Storefront browsing, search/filter/sort, featured game lookup, and game detail retrieval.
- `library.repository.ts` (`LibraryRepository`): Owned digital licenses listing with keyword filter and owned game detail view.
- `order.repository.ts` (`OrderRepository`): Checkout summary queries, atomic `BEGIN`/`COMMIT` checkout transaction (order + library grant + wishlist cleanup), and order history.
- `publisher.repository.ts` (`PublisherRepository`): SDG 8 studio spotlight list and publisher profile with published titles.
- `review.repository.ts` (`ReviewRepository`): Community reviews CRUD and ownership checks.
- `user-detail.repository.ts` (`UserDetailRepository`): User profile retrieval with server-computed age and profile updates.
- `wishlist.repository.ts` (`WishlistRepository`): Wishlist listing, membership/ownership checks, addition, and removal.

## Adding a New Repository

1. Create `src/repositories/<feature>.repository.ts`.
2. Wrap all raw SQL queries inside an exported `PascalCase` class accepting `DatabaseConfig` via constructor DI.
3. Export the class from `src/repositories/index.ts`.
