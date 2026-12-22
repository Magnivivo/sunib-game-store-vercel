# Automated Jest Test Suite

Per-feature Jest automated tests (ES Modules) covering every endpoint and error case in `backend/docs/sunib_game_store_api_specification.md`.

## Files

- `helpers/test-server.helper.ts` (`TestServerHelper`, `InMemoryDatabaseMock`): Boots `ServerApp` on an ephemeral port with an isolated in-memory PostgreSQL mock for fast, deterministic tests.
- `health.test.ts`: Base route, `GET /api/health` (200 & 503), and 404 fallback.
- `auth.test.ts`: Module 1 — Sign Up, Log In, 6-digit OTP verification, and 180-second rate limiting.
- `game.test.ts`: Module 2 & 3a — Storefront browsing, search/filter/sort, featured hero game, and game details.
- `publisher.test.ts`: Module 2c & 4 — SDG 8 studio spotlight list and publisher profile with published titles.
- `review.test.ts`: Module 3b–3e — Community reviews list, post, edit, delete, and ownership guards.
- `wishlist.test.ts`: Module 5 — Wishlist retrieval with subtotal, add (with duplicate/owned checks), and remove.
- `order.test.ts`: Module 6 — Checkout summary (`platformFee: 0`), transactional checkout, and order history.
- `library.test.ts`: Module 7 — Owned game library listing with keyword filter and owned game details.
- `user-detail.test.ts`: Module 8 — User profile retrieval (`computedAge`, `memberSince`) and updates (read-only email).
- `admin.test.ts`: Module 9 — Admin role guards and CRUD for games and publishers.

## Running Tests

```bash
# Run all feature test suites
npm test

# Run a single feature test suite
npm test -- test/auth.test.ts
```
