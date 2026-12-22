# Routes

Feature route classes following the `kebab-case.route.ts` naming convention. All feature routers are aggregated by `ApiRoutes` in `index.ts` and mounted under `/api`.

## Registered Endpoints

| Feature File | Mount Path | Endpoints |
| :--- | :--- | :--- |
| `health.route.ts` | `/api/health` | `GET /` |
| `auth.route.ts` | `/api/auth` | `POST /register`, `POST /login`, `POST /verify-email`, `POST /resend-verification`, `POST /send-verification-email` |
| `game.route.ts` | `/api/games` | `GET /`, `GET /featured`, `GET /:gameId` |
| `review.route.ts` | `/api/games` | `GET /:gameId/reviews`, `POST /:gameId/reviews`, `PUT /:gameId/reviews/:reviewId`, `DELETE /:gameId/reviews/:reviewId` |
| `publisher.route.ts` | `/api/publishers` | `GET /`, `GET /:publisherId` |
| `wishlist.route.ts` | `/api/wishlist` | `GET /`, `POST /`, `DELETE /:gameId` |
| `order.route.ts` | `/api/orders` | `GET /checkout/:gameId`, `POST /checkout`, `GET /history` |
| `library.route.ts` | `/api/library` | `GET /`, `GET /:gameId` |
| `user-detail.route.ts` | `/api/users` | `GET /me`, `PUT /me` |
| `admin.route.ts` | `/api/admin` | `POST /games`, `PUT /games/:gameId`, `DELETE /games/:gameId`, `POST /publishers` |

## Adding a New Feature Route

1. Create `src/routes/<feature>.route.ts` exporting a `PascalCase` route class with `getRouter()`.
2. Register and mount it inside `ApiRoutes` in `src/routes/index.ts`.
3. Update the table above.
