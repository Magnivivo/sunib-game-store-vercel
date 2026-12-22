# Sunib Game Store — API & Project Specification

> **AI Coding Assistant Context:** Use this document as the single source of truth when generating backend API routes, controllers, services, repositories, Zod validators, and raw SQL queries for the **Sunib Game Store** project. Do **not** use any ORM (Prisma, Drizzle, Sequelize, etc.)—use parameterized raw SQL via `pg` (`node-postgres`).

## 0. Mandatory Coding Principles & Commands (For AI / Anti Gravity)

When generating or refactoring **any** file in this project, strictly follow these rules:

1. **Class-Based Encapsulation (Wrap Code in a Class):**

   * **Every file** containing business logic, HTTP handling, database access, middleware, routes, or utilities **must** wrap its code inside an exported **Class** using `PascalCase` naming (e.g., `AuthController`, `AuthService`, `AuthRepository`, `AuthRoutes`, `DatabaseConfig`, `EnvConfig`, `Logger`).

   * Avoid loose/standalone top-level functions for core logic; expose behaviors as class methods (e.g., `public async register(...)`).

   * Use dependency injection via the constructor where appropriate (e.g., `AuthController` receives `AuthService`, `AuthService` receives `AuthRepository`).

2. **Modular Programming Concept:**

   * Follow strict **Separation of Concerns (SoC)**: each module handles one single responsibility.

   * Layer flow: **Routes (`*.route.ts`) -> Middlewares -> Controllers (`*.controller.ts`) -> Services (`*.service.ts`) -> Repositories (`*.repository.ts`) -> Neon PostgreSQL (`pg.Pool`)**.

   * **Never** write SQL queries inside Controllers or Services—SQL belongs exclusively inside `*.repository.ts` classes using parameterized queries (`$1, $2`).

   * **Never** put Express `req`/`res` objects inside Services or Repositories—keep them strictly in `*.controller.ts`.

   * Organize code by **one file per feature/domain module** across every layer (`auth`, `game`, `publisher`, `review`, `wishlist`, `order`, `library`, `user-detail`, `admin`, `health`).

3. **Feature-Based File Naming Architecture (`kebab-case.<layer>.ts`):**

   * Every feature has its own dedicated file inside each layer folder using **kebab-case** with a dot-separated layer suffix:
     * Routes: `src/routes/<feature>.route.ts` (e.g., `auth.route.ts`, `game.route.ts`, `user-detail.route.ts`, `health.route.ts`, `admin.route.ts`)
     * Controllers: `src/controllers/<feature>.controller.ts` (e.g., `auth.controller.ts`, `game.controller.ts`, `order.controller.ts`)
     * Services: `src/services/<feature>.service.ts` (e.g., `auth.service.ts`, `game.service.ts`, `order.service.ts`)
     * Repositories: `src/repositories/<feature>.repository.ts` (e.g., `auth.repository.ts`, `game.repository.ts`, `order.repository.ts`)
     * Types: `src/types/<feature>.type.ts` (e.g., `auth.type.ts`, `game.type.ts`, `order.type.ts`)
   * Each folder (especially `src/routes/`) **must** include:
     * `index.ts` — aggregates and exports all feature modules in that folder (e.g., mounting all routes under `/api/...`).
     * `readme.md` — brief documentation listing the files/endpoints inside that folder and how to add a new feature file.

4. **Strict TypeScript & Raw SQL Only:**

   * No ORMs allowed. Use `node-postgres` (`pg`) with parameterized queries and explicit `BEGIN` / `COMMIT` / `ROLLBACK` transactions for checkout.

   * Validate environment variables and request payloads with **Zod**.

   * No `any` types; define interfaces/types inside `src/types/`.

### Quick AI Command Template

```text
Read @API_SPEC.md and implement Module <NUMBER> (<MODULE_NAME>).
Requirements:
- Follow the feature-per-file architecture using kebab-case.<layer>.ts naming:
  - src/routes/<feature>.route.ts (register it in src/routes/index.ts and update src/routes/readme.md)
  - src/controllers/<feature>.controller.ts
  - src/services/<feature>.service.ts
  - src/repositories/<feature>.repository.ts
  - src/types/<feature>.type.ts
- Wrap all code in every file inside a clean exported Class (PascalCase).
- Follow modular programming with strict Separation of Concerns (Routes -> Controller -> Service -> Repository).
- Use parameterized raw SQL via pg.Pool (no ORM) and Zod validation.
- Enforce exact JSON response envelopes and HTTP status codes from API_SPEC.md.
```

## 1. Project Setup & Architecture

### Tech Stack

| Layer | Technology | 
| ----- | ----- | 
| **Runtime** | Node.js (v26.x LTS) | 
| **Backend Framework** | Express.js (v5.x, active latest 5.3.0) | 
| **Frontend Framework** | Next.js (v16.x Active LTS, App Router) | 
| **Database Driver** | `node-postgres` (`pg` latest v8.23.1) — **No ORM** | 
| **Database** | PostgreSQL (via Neon, PostgreSQL 16/17) | 
| **Email Service** | Nodemailer (6-digit OTP verification blasting, 180s rate limit) | 
| **Validation** | Zod | 
| **Hosting (FE & BE)** | Render (Free Web Service) | 

### Monorepo File Structure

```text
sunib-game-store/
├── database/                         # Version-controlled raw SQL (Neon PostgreSQL)
│   ├── schema.sql                    # CREATE TABLE, constraints, indexes
│   ├── seed.sql                      # Dummy data (games, genres, sample users)
│   └── queries.sql                   # Reference/testing SQL queries
│
├── backend/                          # Express.js + TypeScript + node-postgres (No ORM)
│   ├── src/
│   │   ├── config/
│   │   │   ├── database.ts           # pg Pool instance (Neon connection)
│   │   │   └── env.ts                # Environment variables validation (Zod)
│   │   ├── controllers/
│   │   │   ├── admin.controller.ts
│   │   │   ├── auth.controller.ts
│   │   │   ├── game.controller.ts
│   │   │   ├── health.controller.ts
│   │   │   ├── library.controller.ts
│   │   │   ├── order.controller.ts
│   │   │   ├── publisher.controller.ts
│   │   │   ├── review.controller.ts
│   │   │   ├── user-detail.controller.ts
│   │   │   ├── wishlist.controller.ts
│   │   │   ├── index.ts
│   │   │   └── readme.md
│   │   ├── middlewares/
│   │   │   ├── auth.middleware.ts    # JWT verification & role guard
│   │   │   ├── error-handler.middleware.ts
│   │   │   ├── rate-limiter.middleware.ts # API rate limiting (incl. 180s email limit)
│   │   │   ├── validator.middleware.ts    # Zod request validation middleware
│   │   │   └── readme.md
│   │   ├── repositories/
│   │   │   ├── admin.repository.ts
│   │   │   ├── auth.repository.ts
│   │   │   ├── game.repository.ts
│   │   │   ├── library.repository.ts
│   │   │   ├── order.repository.ts   # Raw SQL with BEGIN/COMMIT transactions
│   │   │   ├── publisher.repository.ts
│   │   │   ├── review.repository.ts
│   │   │   ├── user-detail.repository.ts
│   │   │   ├── wishlist.repository.ts
│   │   │   ├── index.ts
│   │   │   └── readme.md
│   │   ├── routes/
│   │   │   ├── admin.route.ts
│   │   │   ├── auth.route.ts
│   │   │   ├── game.route.ts
│   │   │   ├── health.route.ts
│   │   │   ├── library.route.ts
│   │   │   ├── order.route.ts
│   │   │   ├── publisher.route.ts
│   │   │   ├── review.route.ts
│   │   │   ├── user-detail.route.ts
│   │   │   ├── wishlist.route.ts
│   │   │   ├── index.ts              # Route aggregator (/api/...)
│   │   │   └── readme.md             # Route conventions & list
│   │   ├── services/
│   │   │   ├── admin.service.ts
│   │   │   ├── auth.service.ts       # Hashing, JWT, Nodemailer OTP
│   │   │   ├── game.service.ts
│   │   │   ├── library.service.ts
│   │   │   ├── order.service.ts
│   │   │   ├── publisher.service.ts
│   │   │   ├── review.service.ts
│   │   │   ├── user-detail.service.ts
│   │   │   ├── wishlist.service.ts
│   │   │   ├── index.ts
│   │   │   └── readme.md
│   │   ├── types/
│   │   │   ├── express.d.ts          # Express Request type extensions
│   │   │   ├── admin.type.ts
│   │   │   ├── auth.type.ts
│   │   │   ├── game.type.ts
│   │   │   ├── library.type.ts
│   │   │   ├── order.type.ts
│   │   │   ├── publisher.type.ts
│   │   │   ├── review.type.ts
│   │   │   ├── user-detail.type.ts
│   │   │   └── wishlist.type.ts
│   │   ├── utils/
│   │   │   ├── async-handler.util.ts # Async route wrapper
│   │   │   ├── error-classes.util.ts # Custom AppError classes
│   │   │   ├── logger.util.ts        # Logging utility
│   │   │   └── validation.util.ts    # Zod validation schemas
│   │   └── index.ts                  # Entry point (Express app & server start)
│   ├── .env                          # Local secrets (Git ignored)
│   ├── .env.example                  # Template for teammate
│   ├── .eslintrc.json
│   ├── .prettierrc
│   ├── nodemon.json
│   ├── package.json
│   └── tsconfig.json
│
├── frontend/                         # Next.js (App Router) + TypeScript + Tailwind CSS
│   ├── public/images/                # Static assets, placeholders, logos
│   ├── src/
│   │   ├── app/
│   │   │   ├── layout.tsx
│   │   │   ├── page.tsx              # Home / Featured Game Store page
│   │   │   ├── globals.css
│   │   │   ├── games/
│   │   │   │   ├── page.tsx          # All games catalog (search & filter)
│   │   │   │   └── [id]/page.tsx     # Single game detail page
│   │   │   ├── cart/page.tsx         # Shopping cart & checkout
│   │   │   ├── orders/page.tsx       # User purchase history
│   │   │   ├── admin/games/page.tsx  # Admin dashboard (Create/Update/Delete games)
│   │   │   └── (auth)/
│   │   │       ├── login/page.tsx
│   │   │       └── register/page.tsx
│   │   ├── components/
│   │   │   ├── ui/                   # Button, Input, Modal
│   │   │   ├── layout/               # Navbar, Footer, Sidebar
│   │   │   └── games/                # GameCard, GameForm, GameFilter
│   │   ├── lib/
│   │   │   ├── apiClient.ts          # Fetch/Axios wrapper pointing to NEXT_PUBLIC_API_URL
│   │   │   └── utils.ts              # Formatters (currency, dates)
│   │   ├── services/                 # authService.ts, gameService.ts, orderService.ts
│   │   ├── hooks/                    # useAuth.ts, useCart.ts
│   │   └── types/                    # game.types.ts, order.types.ts, user.types.ts
│   ├── .env.local                    # Local API URL (Git ignored)
│   ├── .env.example                  # Template for teammate
│   ├── next.config.ts
│   ├── package.json
│   └── tsconfig.json
│
├── .gitignore                        # Ignores node_modules, .env*, .next, dist
└── README.md                         # Project documentation & setup guide
```

### Naming Conventions

1. **Folders:** `kebab-case` (e.g., `user-management/`, `auth-service/`)

2. **Backend Feature Files:** `kebab-case.<layer>.ts` (e.g., `auth.route.ts`, `user-detail.route.ts`, `game.controller.ts`, `order.service.ts`, `order.repository.ts`, `auth.type.ts`)

3. **Variables & Functions:** `camelCase` (e.g., `getUserData`, `isAuthenticated`)

4. **Classes:** `PascalCase` (e.g., `UserDetailController`, `AuthService`, `AuthRoutes`)

5. **Interfaces & Types:** `PascalCase` (e.g., `IUser`, `IAuthResponse`, `UserPayload`, `ApiResponse`)

6. **Constants:** `UPPER_SNAKE_CASE` (e.g., `API_BASE_URL`, `MAX_FILE_SIZE`)

7. **Booleans:** Prefix with `is`, `has`, or `should` (e.g., `isActive`, `hasPermission`, `shouldUpdate`)

## 2. Core Feature Modules

1. **Authentication & Security:** Sign Up (Identity, Contact, Personal, Security), Log In (Email or Username + Password), and 6-digit OTP Email Verification via **Nodemailer** with a strict **3-minute (180-second)** rate limit per email/user.

2. **Storefront & Global Search:** Global search bar, Featured Game Hero Banner, Browse PC Games (filter by Category, Price tier, Sort order), and SDG 8 Studio Spotlight.

3. **Game Detail & Community Reviews:** Game overview & PC minimum system requirements, Buy Now / Wishlist toggle, and Community Reviews (view average rating, create/edit/delete 1–5 star reviews).

4. **Publisher / Studio Profile:** Studio metadata (country, SDG 8 badge, website, contact email, total titles) and list of published games.

5. **My Wishlist:** Saved titles sorted by most recently added, remove action, single-game Buy Now, and Wishlist Subtotal.

6. **Single-Game Checkout & Orders:** Order summary (`platformFee: 0`), payment method (Credit Card or E-Wallet), instant digital license delivery via PostgreSQL transaction (`BEGIN`/`COMMIT`), and Order History.

7. **My Game Library:** Owned licenses list with keyword filter and owned game dashboard (purchase date, status, system requirements, user's own review).

8. **Account Details (User Profile):** Profile summary (Verified badge, member since) and editable account details (Email is read-only; Age is server-computed from `dateOfBirth`).

9. **Catalog Console (Admin CRUD):** Create, update, and delete games, system requirements, and publishers (`ADMIN` role only).

## 3. API Endpoint Specifications

All responses follow the standard JSON envelope:

* Success: `{ "success": true, "message"?: "...", "data": ... }`

* Error: `{ "success": false, "message": "...", "errors"?: [...] }`

### Module 1: Authentication & Security

#### 1a. User Sign Up (Create Account)

* **Method & Path:** `POST /api/auth/register`

* **Auth:** Public (`Bearer: None`)

* **Description:** Registers a new player account with identity, contact, personal details, and hashed password, then dispatches a 6-digit verification code to the user's email via Nodemailer with a 3-minute (180-second) cooldown.

**Request Body:**

```json
{
  "username": "johndoe",
  "firstName": "John",
  "lastName": "Doe",
  "surname": "Doe",
  "email": "johndoe@sunib.ac.id",
  "phone": "+62 812-3456-7890",
  "country": "Indonesia",
  "gender": "M",
  "dateOfBirth": "2002-05-14",
  "password": "password123",
  "confirmPassword": "password123"
}
```

**Success Response — `201 Created`:**

```json
{
  "success": true,
  "message": "Account created. Verification code sent via Nodemailer to johndoe@sunib.ac.id.",
  "data": {
    "userId": "usr_01",
    "username": "johndoe",
    "email": "johndoe@sunib.ac.id",
    "isVerified": false,
    "cooldownSeconds": 180,
    "expiresInSeconds": 180
  }
}
```

**Error Responses:**

* **`400 Bad Request`:** Validation failed / passwords do not match

```json
{
  "success": false,
  "message": "Validation failed",
  "errors": ["Passwords do not match"]
}
```

* **`409 Conflict`:** Username or email already exists

```json
{
  "success": false,
  "message": "Email or username is already registered."
}
```

#### 1b. User Log In

* **Method & Path:** `POST /api/auth/login`

* **Auth:** Public (`Bearer: None`)

* **Description:** Authenticates a user using either their email or username along with their password and returns a JWT access token.

**Request Body:**

```json
{
  "identifier": "johndoe",
  "password": "password123"
}
```

**Success Response — `200 OK`:**

```json
{
  "success": true,
  "message": "Login successful",
  "data": {
    "accessToken": "eyJhbGciOiJIUzI1NiIs...",
    "user": {
      "userId": "usr_01",
      "username": "johndoe",
      "email": "johndoe@sunib.ac.id",
      "isVerified": true,
      "role": "USER"
    }
  }
}
```

**Error Response — `401 Unauthorized`:**

```json
{
  "success": false,
  "message": "Invalid username/email or password."
}
```

#### 1c. Verify Email (6-Digit Code)

* **Method & Path:** `POST /api/auth/verify-email`

* **Auth:** Required (`Bearer: JWT Access Token`)

* **Description:** Validates the 6-digit OTP code sent to the user's email to mark the account as verified.

**Request Body:**

```json
{
  "email": "johndoe@sunib.ac.id",
  "code": "482915"
}
```

**Success Response — `200 OK`:**

```json
{
  "success": true,
  "message": "Email verified successfully.",
  "data": {
    "isVerified": true
  }
}
```

**Error Response — `400 Bad Request`:**

```json
{
  "success": false,
  "message": "Verification code is invalid or has expired."
}
```

#### 1d. Resend Verification Code

* **Method & Path:** `POST /api/auth/resend-verification`

* **Auth:** Required (`Bearer: JWT Access Token`)

* **Description:** Triggers Nodemailer to re-send the 6-digit verification code to the user's actual email address, protected by a strict **3-minute (180-second)** rate limit (1 request per 180s).

**Request Body:**

```json
{
  "email": "johndoe@sunib.ac.id"
}
```

**Success Response — `200 OK`:**

```json
{
  "success": true,
  "message": "A new verification code has been sent via Nodemailer.",
  "data": {
    "rateLimitSeconds": 180,
    "cooldownSeconds": 180,
    "expiresInSeconds": 180
  }
}
```

**Error Response — `429 Too Many Requests`:**

```json
{
  "success": false,
  "message": "Please wait before requesting a new code. Only 1 request allowed every 3 minutes (180 seconds).",
  "retryAfterSeconds": 180
}
```

#### 1e. Send / Blast Verification Email (Nodemailer)

* **Method & Path:** `POST /api/auth/send-verification-email`

* **Auth:** Required (`Bearer: JWT Access Token`)

* **Description:** Dispatches a Nodemailer verification email containing the 6-digit OTP code to the target email address, enforcing a single-request rate limit every 3 minutes (180 seconds).

**Request Body:**

```json
{
  "email": "johndoe@sunib.ac.id"
}
```

**Success Response — `200 OK`:**

```json
{
  "success": true,
  "message": "Verification email dispatched via Nodemailer.",
  "data": {
    "email": "johndoe@sunib.ac.id",
    "provider": "nodemailer",
    "rateLimitSeconds": 180,
    "expiresInSeconds": 180
  }
}
```

**Error Response — `429 Too Many Requests`:**

```json
{
  "success": false,
  "message": "Rate limit exceeded. Only 1 verification email is allowed every 3 minutes (180 seconds).",
  "retryAfterSeconds": 142
}
```

### Module 2: Storefront & Global Search

#### 2a. Browse, Search, Filter & Sort Games

* **Method & Path:** `GET /api/games?search=&category=All&price=All&sort=highest_rated`

* **Auth:** Optional (`Bearer: Optional JWT` — includes `isInLibrary` and `isWishlisted` when authenticated)

* **Query Params:** `search`, `category`, `price` (`all` | `free` | `paid`), `sort` (`highest_rated` | `newest` | `price_asc` | `price_desc`)

**Success Response — `200 OK`:**

```json
{
  "success": true,
  "data": [
    {
      "gameId": "gm_01",
      "title": "Dota 2",
      "shortDescription": "MOBA Game",
      "category": "Action",
      "price": 0,
      "isFree": true,
      "averageRating": 5.0,
      "reviewCount": 1,
      "publisher": {
        "publisherId": "pub_01",
        "name": "Valve",
        "country": "USA"
      },
      "isInLibrary": true
    }
  ]
}
```

**Error Response — `400 Bad Request`:**

```json
{
  "success": false,
  "message": "Invalid filter or sort parameter."
}
```

#### 2b. Get Featured Hero Game

* **Method & Path:** `GET /api/games/featured`

* **Auth:** Optional (`Bearer: Optional JWT`)

* **Description:** Fetches the highlighted game displayed in the Storefront hero banner.

**Success Response — `200 OK`:**

```json
{
  "success": true,
  "data": {
    "gameId": "gm_03",
    "title": "Assassins Creed",
    "category": "Action",
    "licenseType": "PC DIGITAL LICENSE",
    "description": "Action Adventure Game - Step into a richly detailed historical world crafted by Ubisoft with direct creator support and instant library delivery.",
    "price": 500000,
    "publisher": {
      "publisherId": "pub_02",
      "name": "Ubisoft",
      "country": "France"
    }
  }
}
```

**Error Response — `404 Not Found`:**

```json
{
  "success": false,
  "message": "No featured game available."
}
```

#### 2c. Get SDG 8 Studio Spotlight (Publishers List)

* **Method & Path:** `GET /api/publishers`

* **Auth:** Public (`Bearer: None`)

* **Description:** Returns the list of Creative Economy Partner studios shown in the Storefront spotlight section.

**Success Response — `200 OK`:**

```json
{
  "success": true,
  "data": [
    {
      "publisherId": "pub_01",
      "code": "VL",
      "name": "Valve",
      "country": "USA",
      "publishedTitlesCount": 1
    },
    {
      "publisherId": "pub_02",
      "code": "UB",
      "name": "Ubisoft",
      "country": "France",
      "publishedTitlesCount": 1
    }
  ]
}
```

**Error Response — `500 Internal Server Error`:**

```json
{
  "success": false,
  "message": "Failed to fetch publishers."
}
```

### Module 3: Game Detail & Community Reviews

#### 3a. Get Game Details

* **Method & Path:** `GET /api/games/:gameId`

* **Auth:** Optional (`Bearer: Optional JWT`)

* **Path Param:** `gameId`

**Success Response — `200 OK`:**

```json
{
  "success": true,
  "data": {
    "gameId": "gm_03",
    "title": "Assassins Creed",
    "category": "Action",
    "tags": ["Action", "Singleplayer"],
    "licenseType": "PC DIGITAL LICENSE",
    "description": "Action Adventure Game - Navigate historically grounded cities with fluid parkour, tactical stealth, and rich narrative missions crafted by Ubisoft.",
    "price": 500000,
    "averageRating": 4.0,
    "reviewCount": 1,
    "isWishlisted": true,
    "isInLibrary": false,
    "publisher": {
      "publisherId": "pub_02",
      "code": "UB",
      "name": "Ubisoft",
      "country": "France"
    },
    "systemRequirements": {
      "os": "Win 10/11",
      "processor": "Intel i5",
      "ram": "16 GB RAM",
      "gpu": "NVIDIA GTX 1060",
      "storage": "100 GB available space"
    }
  }
}
```

**Error Response — `404 Not Found`:**

```json
{
  "success": false,
  "message": "Game not found."
}
```

#### 3b. Get Community Reviews for a Game

* **Method & Path:** `GET /api/games/:gameId/reviews`

* **Auth:** Public (`Bearer: None`)

* **Path Param:** `gameId`

**Success Response — `200 OK`:**

```json
{
  "success": true,
  "data": {
    "averageRating": 4.0,
    "totalReviews": 1,
    "reviews": [
      {
        "reviewId": "rev_01",
        "username": "janesmith",
        "rating": 4,
        "comment": "Grafik mantap.",
        "createdAt": "2026-11-28"
      }
    ]
  }
}
```

**Error Response — `404 Not Found`:**

```json
{
  "success": false,
  "message": "Game not found."
}
```

#### 3c. Post a Game Review

* **Method & Path:** `POST /api/games/:gameId/reviews`

* **Auth:** Required (`Bearer: JWT Access Token`)

* **Path Param:** `gameId`

**Request Body:**

```json
{
  "rating": 5,
  "comment": "Game sangat seru!"
}
```

**Success Response — `201 Created`:**

```json
{
  "success": true,
  "message": "Review posted successfully.",
  "data": {
    "reviewId": "rev_02",
    "gameId": "gm_03",
    "username": "johndoe",
    "rating": 5,
    "comment": "Game sangat seru!",
    "createdAt": "2026-12-18"
  }
}
```

**Error Responses:**

* **`400 Bad Request`:** Rating outside 1–5 or empty comment

```json
{
  "success": false,
  "message": "Rating must be between 1 and 5."
}
```

* **`409 Conflict`:** User already reviewed this game

```json
{
  "success": false,
  "message": "You have already reviewed this game."
}
```

#### 3d. Update Own Review

* **Method & Path:** `PUT /api/games/:gameId/reviews/:reviewId`

* **Auth:** Required (`Bearer: JWT Access Token`)

* **Path Params:** `gameId`, `reviewId`

**Request Body:**

```json
{
  "rating": 5,
  "comment": "Updated: Gameplay dan grafik sangat mantap!"
}
```

**Success Response — `200 OK`:**

```json
{
  "success": true,
  "message": "Review updated successfully.",
  "data": {
    "reviewId": "rev_02",
    "rating": 5,
    "comment": "Updated: Gameplay dan grafik sangat mantap!"
  }
}
```

**Error Response — `403 Forbidden`:**

```json
{
  "success": false,
  "message": "You can only edit your own review."
}
```

#### 3e. Delete Own Review

* **Method & Path:** `DELETE /api/games/:gameId/reviews/:reviewId`

* **Auth:** Required (`Bearer: JWT Access Token`)

* **Path Params:** `gameId`, `reviewId`

**Success Response — `200 OK`:**

```json
{
  "success": true,
  "message": "Review deleted successfully."
}
```

**Error Response — `403 Forbidden` / `404 Not Found`:**

```json
{
  "success": false,
  "message": "Review not found or unauthorized."
}
```

### Module 4: Publisher / Studio Profile

#### 4a. Get Publisher Profile & Published Titles

* **Method & Path:** `GET /api/publishers/:publisherId`

* **Auth:** Optional (`Bearer: Optional JWT`)

* **Path Param:** `publisherId`

**Success Response — `200 OK`:**

```json
{
  "success": true,
  "data": {
    "publisherId": "pub_01",
    "code": "VL",
    "name": "Valve",
    "country": "USA",
    "website": "valve.com",
    "contactEmail": "contact@valve.com",
    "isSdg8Partner": true,
    "publishedTitlesCount": 1,
    "games": [
      {
        "gameId": "gm_01",
        "title": "Dota 2",
        "shortDescription": "MOBA Game",
        "category": "Action",
        "price": 0,
        "isFree": true,
        "averageRating": 5.0,
        "reviewCount": 1,
        "isInLibrary": true
      }
    ]
  }
}
```

**Error Response — `404 Not Found`:**

```json
{
  "success": false,
  "message": "Publisher not found."
}
```

### Module 5: My Wishlist

#### 5a. Get User Wishlist & Subtotal

* **Method & Path:** `GET /api/wishlist`

* **Auth:** Required (`Bearer: JWT Access Token`)

**Success Response — `200 OK`:**

```json
{
  "success": true,
  "data": {
    "totalItems": 1,
    "subtotal": 500000,
    "items": [
      {
        "gameId": "gm_03",
        "title": "Assassins Creed",
        "category": "Action",
        "publisherName": "Ubisoft",
        "publisherCountry": "France",
        "price": 500000,
        "addedAt": "2026-12-01"
      }
    ]
  }
}
```

**Error Response — `401 Unauthorized`:**

```json
{
  "success": false,
  "message": "Authentication required."
}
```

#### 5b. Add Game to Wishlist

* **Method & Path:** `POST /api/wishlist`

* **Auth:** Required (`Bearer: JWT Access Token`)

**Request Body:**

```json
{
  "gameId": "gm_03"
}
```

**Success Response — `201 Created`:**

```json
{
  "success": true,
  "message": "Game added to wishlist.",
  "data": {
    "gameId": "gm_03",
    "addedAt": "2026-12-01"
  }
}
```

**Error Response — `409 Conflict`:**

```json
{
  "success": false,
  "message": "Game is already in your wishlist or library."
}
```

#### 5c. Remove Game from Wishlist

* **Method & Path:** `DELETE /api/wishlist/:gameId`

* **Auth:** Required (`Bearer: JWT Access Token`)

* **Path Param:** `gameId`

**Success Response — `200 OK`:**

```json
{
  "success": true,
  "message": "Game removed from wishlist."
}
```

**Error Response — `404 Not Found`:**

```json
{
  "success": false,
  "message": "Game not found in wishlist."
}
```

### Module 6: Single-Game Checkout & Orders

#### 6a. Get Checkout Summary

* **Method & Path:** `GET /api/orders/checkout/:gameId`

* **Auth:** Required (`Bearer: JWT Access Token`)

* **Path Param:** `gameId`

**Success Response — `200 OK`:**

```json
{
  "success": true,
  "data": {
    "gameId": "gm_03",
    "title": "Assassins Creed",
    "publisherName": "Ubisoft",
    "publisherCountry": "France",
    "licensePrice": 500000,
    "platformFee": 0,
    "totalAmount": 500000
  }
}
```

**Error Response — `409 Conflict`:**

```json
{
  "success": false,
  "message": "You already own this digital license."
}
```

#### 6b. Complete Order & Process Payment

* **Method & Path:** `POST /api/orders/checkout`

* **Auth:** Required (`Bearer: JWT Access Token`)

* **Description:** Executes a PostgreSQL transaction (`BEGIN`/`COMMIT`) to record the order, process payment (`CREDIT_CARD` or E-Wallet), grant the digital license to the user's library, and remove the game from the user's wishlist if present.

**Request Body:**

```json
{
  "gameId": "gm_03",
  "paymentMethod": "CREDIT_CARD",
  "paymentDetails": {
    "cardholderName": "John Doe",
    "cardNumberLast4": "4242"
  }
}
```

**Success Response — `201 Created`:**

```json
{
  "success": true,
  "message": "Payment successful. Assassins Creed has been added to your game library.",
  "data": {
    "orderId": "ord_101",
    "gameId": "gm_03",
    "gameTitle": "Assassins Creed",
    "amountPaid": 500000,
    "paymentMethod": "CREDIT_CARD",
    "paymentStatus": "PAID",
    "purchasedAt": "2026-12-18"
  }
}
```

**Error Response — `400 Bad Request` / `409 Conflict`:**

```json
{
  "success": false,
  "message": "Invalid payment method or game already owned."
}
```

#### 6c. Get Order & Payment History

* **Method & Path:** `GET /api/orders/history`

* **Auth:** Required (`Bearer: JWT Access Token`)

**Success Response — `200 OK`:**

```json
{
  "success": true,
  "data": [
    {
      "orderId": "ord_101",
      "gameTitle": "Assassins Creed",
      "publisherName": "Ubisoft",
      "amountPaid": 500000,
      "paymentMethod": "CREDIT_CARD",
      "status": "PAID",
      "purchasedAt": "2026-12-18"
    }
  ]
}
```

**Error Response — `401 Unauthorized`:**

```json
{
  "success": false,
  "message": "Authentication required."
}
```

### Module 7: My Game Library

#### 7a. Get Owned Games (with Filter)

* **Method & Path:** `GET /api/library?search=`

* **Auth:** Required (`Bearer: JWT Access Token`)

* **Query Param:** `search` (optional)

**Success Response — `200 OK`:**

```json
{
  "success": true,
  "data": {
    "totalOwned": 1,
    "games": [
      {
        "gameId": "gm_01",
        "code": "D2",
        "title": "Dota 2",
        "publisherName": "Valve",
        "publisherCountry": "USA",
        "category": "Action",
        "status": "Ready",
        "purchasedAt": "2026-11-15"
      }
    ]
  }
}
```

**Error Response — `401 Unauthorized`:**

```json
{
  "success": false,
  "message": "Authentication required."
}
```

#### 7b. Get Owned Game Library Details

* **Method & Path:** `GET /api/library/:gameId`

* **Auth:** Required (`Bearer: JWT Access Token`)

* **Path Param:** `gameId`

**Success Response — `200 OK`:**

```json
{
  "success": true,
  "data": {
    "gameId": "gm_01",
    "title": "Dota 2",
    "publisherName": "Valve",
    "category": "Action",
    "purchasedAt": "2026-11-15",
    "description": "MOBA Game - Every day, millions of players worldwide enter battle as one of over a hundred Dota heroes in a 5v5 team clash.",
    "userReview": {
      "reviewId": "rev_01",
      "rating": 5,
      "comment": "Game sangat seru!"
    },
    "systemRequirements": {
      "os": "Win 10",
      "processor": "Intel i3",
      "ram": "8 GB RAM",
      "gpu": "NVIDIA GTX 660",
      "storage": "60 GB available space"
    }
  }
}
```

**Error Response — `404 Not Found`:**

```json
{
  "success": false,
  "message": "Game not found in your library."
}
```

### Module 8: Account Details (User Profile)

#### 8a. Get Account Details

* **Method & Path:** `GET /api/users/me`

* **Auth:** Required (`Bearer: JWT Access Token`)

**Success Response — `200 OK`:**

```json
{
  "success": true,
  "data": {
    "userId": "usr_01",
    "username": "johndoe",
    "firstName": "John",
    "lastName": "Doe",
    "surname": "Doe",
    "email": "johndoe@sunib.ac.id",
    "phone": "+62 812-3456-7890",
    "country": "Indonesia",
    "gender": "M",
    "dateOfBirth": "2002-05-14",
    "computedAge": 24,
    "isVerified": true,
    "memberSince": "2026-10-01"
  }
}
```

**Error Response — `401 Unauthorized`:**

```json
{
  "success": false,
  "message": "Authentication required."
}
```

#### 8b. Update Account Details

* **Method & Path:** `PUT /api/users/me`

* **Auth:** Required (`Bearer: JWT Access Token`)

* **Note:** `email` is read-only and must not be updated here. `computedAge` is calculated server-side from `dateOfBirth`.

**Request Body:**

```json
{
  "username": "johndoe",
  "firstName": "John",
  "lastName": "Doe",
  "surname": "Doe",
  "phone": "+62 812-3456-7890",
  "country": "Indonesia",
  "gender": "M",
  "dateOfBirth": "2002-05-14"
}
```

**Success Response — `200 OK`:**

```json
{
  "success": true,
  "message": "Profile updated successfully.",
  "data": {
    "username": "johndoe",
    "computedAge": 24
  }
}
```

**Error Response — `400 Bad Request` / `409 Conflict`:**

```json
{
  "success": false,
  "message": "Username is already taken or input data is invalid."
}
```

### Module 9: Catalog Console (Admin CRUD)

#### 9a. Create New Game

* **Method & Path:** `POST /api/admin/games`

* **Auth:** Required (`Role: ADMIN`, `Bearer: JWT Access Token`)

**Request Body:**

```json
{
  "title": "Monster Hunter",
  "publisherId": "pub_03",
  "category": "RPG",
  "tags": ["RPG", "Co-op"],
  "description": "Hunt colossal monsters across vibrant ecosystems.",
  "price": 600000,
  "systemRequirements": {
    "os": "Win 10/11",
    "processor": "Intel i5",
    "ram": "16 GB RAM",
    "gpu": "NVIDIA GTX 1060",
    "storage": "80 GB available space"
  }
}
```

**Success Response — `201 Created`:**

```json
{
  "success": true,
  "message": "Game created successfully.",
  "data": {
    "gameId": "gm_04",
    "title": "Monster Hunter"
  }
}
```

**Error Response — `403 Forbidden`:**

```json
{
  "success": false,
  "message": "Admin access required."
}
```

#### 9b. Update Existing Game

* **Method & Path:** `PUT /api/admin/games/:gameId`

* **Auth:** Required (`Role: ADMIN`, `Bearer: JWT Access Token`)

* **Path Param:** `gameId`

**Request Body:**

```json
{
  "title": "Monster Hunter",
  "price": 550000,
  "category": "RPG"
}
```

**Success Response — `200 OK`:**

```json
{
  "success": true,
  "message": "Game updated successfully."
}
```

**Error Response — `403 Forbidden` / `404 Not Found`:**

```json
{
  "success": false,
  "message": "Game not found or admin access required."
}
```

#### 9c. Delete Game

* **Method & Path:** `DELETE /api/admin/games/:gameId`

* **Auth:** Required (`Role: ADMIN`, `Bearer: JWT Access Token`)

* **Path Param:** `gameId`

**Success Response — `200 OK`:**

```json
{
  "success": true,
  "message": "Game deleted successfully."
}
```

**Error Response — `403 Forbidden` / `404 Not Found`:**

```json
{
  "success": false,
  "message": "Game not found or admin access required."
}
```

#### 9d. Create New Publisher

* **Method & Path:** `POST /api/admin/publishers`

* **Auth:** Required (`Role: ADMIN`, `Bearer: JWT Access Token`)

**Request Body:**

```json
{
  "code": "CP",
  "name": "Capcom",
  "country": "Japan",
  "website": "capcom.com",
  "contactEmail": "contact@capcom.com",
  "isSdg8Partner": true
}
```

**Success Response — `201 Created`:**

```json
{
  "success": true,
  "message": "Publisher created successfully.",
  "data": {
    "publisherId": "pub_03",
    "name": "Capcom"
  }
}
```

**Error Response — `403 Forbidden` / `409 Conflict`:**

```json
{
  "success": false,
  "message": "Publisher already exists or admin access required."
}
```