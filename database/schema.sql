-- 1. Users
CREATE TABLE IF NOT EXISTS users (
  user_id        VARCHAR(50)  PRIMARY KEY,
  username       VARCHAR(50)  NOT NULL UNIQUE,
  first_name     VARCHAR(100) NOT NULL,
  last_name      VARCHAR(100) NOT NULL,
  surname        VARCHAR(100) NOT NULL,
  email          VARCHAR(255) NOT NULL UNIQUE,
  phone          VARCHAR(30)  NOT NULL,
  country        VARCHAR(100) NOT NULL,
  gender         VARCHAR(10)  NOT NULL CHECK (gender IN ('M', 'F', 'Other')),
  date_of_birth  DATE         NOT NULL,
  password_hash  TEXT         NOT NULL,
  role           VARCHAR(20)  NOT NULL DEFAULT 'USER' CHECK (role IN ('USER', 'ADMIN')),
  is_verified    BOOLEAN      NOT NULL DEFAULT FALSE,
  created_at     TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
  updated_at     TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

-- 2. Email Verifications (6-Digit OTP with 180s expiry & rate-limit tracking)
CREATE TABLE IF NOT EXISTS email_verifications (
  verification_id SERIAL       PRIMARY KEY,
  user_id         VARCHAR(50)  NOT NULL REFERENCES users(user_id) ON DELETE CASCADE,
  email           VARCHAR(255) NOT NULL,
  code            VARCHAR(6)   NOT NULL,
  expires_at      TIMESTAMPTZ  NOT NULL,
  last_sent_at    TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
  is_used         BOOLEAN      NOT NULL DEFAULT FALSE,
  created_at      TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

-- 3. Publishers / SDG 8 Creative Economy Partner Studios
CREATE TABLE IF NOT EXISTS publishers (
  publisher_id    VARCHAR(50)  PRIMARY KEY,
  code            VARCHAR(10)  NOT NULL UNIQUE,
  name            VARCHAR(150) NOT NULL UNIQUE,
  country         VARCHAR(100) NOT NULL,
  website         VARCHAR(255) NOT NULL,
  contact_email   VARCHAR(255) NOT NULL,
  is_sdg8_partner BOOLEAN      NOT NULL DEFAULT TRUE,
  created_at      TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
  updated_at      TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

-- 4. Games Catalog
CREATE TABLE IF NOT EXISTS games (
  game_id           VARCHAR(50)  PRIMARY KEY,
  code              VARCHAR(10)  NOT NULL,
  publisher_id      VARCHAR(50)  NOT NULL REFERENCES publishers(publisher_id) ON DELETE RESTRICT,
  title             VARCHAR(200) NOT NULL,
  short_description VARCHAR(300) NOT NULL,
  description       TEXT         NOT NULL,
  category          VARCHAR(100) NOT NULL,
  tags              TEXT[]       NOT NULL DEFAULT '{}',
  license_type      VARCHAR(100) NOT NULL DEFAULT 'PC DIGITAL LICENSE',
  price             INTEGER      NOT NULL DEFAULT 0 CHECK (price >= 0),
  is_featured       BOOLEAN      NOT NULL DEFAULT FALSE,
  created_at        TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
  updated_at        TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

-- 5. PC Minimum System Requirements (1:1 with Games)
CREATE TABLE IF NOT EXISTS system_requirements (
  requirement_id SERIAL       PRIMARY KEY,
  game_id        VARCHAR(50)  NOT NULL UNIQUE REFERENCES games(game_id) ON DELETE CASCADE,
  os             VARCHAR(150) NOT NULL,
  processor      VARCHAR(150) NOT NULL,
  ram            VARCHAR(100) NOT NULL,
  gpu            VARCHAR(150) NOT NULL,
  storage        VARCHAR(100) NOT NULL
);

-- 6. Community Reviews (One review per user per game)
CREATE TABLE IF NOT EXISTS reviews (
  review_id   VARCHAR(50) PRIMARY KEY,
  game_id     VARCHAR(50) NOT NULL REFERENCES games(game_id) ON DELETE CASCADE,
  user_id     VARCHAR(50) NOT NULL REFERENCES users(user_id) ON DELETE CASCADE,
  rating      SMALLINT    NOT NULL CHECK (rating >= 1 AND rating <= 5),
  comment     TEXT        NOT NULL,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT uq_reviews_game_user UNIQUE (game_id, user_id)
);

-- 7. User Wishlists
CREATE TABLE IF NOT EXISTS wishlists (
  user_id   VARCHAR(50) NOT NULL REFERENCES users(user_id) ON DELETE CASCADE,
  game_id   VARCHAR(50) NOT NULL REFERENCES games(game_id) ON DELETE CASCADE,
  added_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (user_id, game_id)
);

-- 8. Orders & Payments
CREATE TABLE IF NOT EXISTS orders (
  order_id        VARCHAR(50)  PRIMARY KEY,
  user_id         VARCHAR(50)  NOT NULL REFERENCES users(user_id) ON DELETE CASCADE,
  game_id         VARCHAR(50)  REFERENCES games(game_id) ON DELETE SET NULL,
  game_title      VARCHAR(200) NOT NULL,
  publisher_name  VARCHAR(150) NOT NULL,
  license_price   INTEGER      NOT NULL CHECK (license_price >= 0),
  platform_fee    INTEGER      NOT NULL DEFAULT 0 CHECK (platform_fee >= 0),
  amount_paid     INTEGER      NOT NULL CHECK (amount_paid >= 0),
  payment_method  VARCHAR(30)  NOT NULL CHECK (payment_method IN ('CREDIT_CARD', 'E_WALLET', 'GOPAY', 'OVO', 'QRIS')),
  payment_details JSONB        NOT NULL DEFAULT '{}'::jsonb,
  payment_status  VARCHAR(20)  NOT NULL DEFAULT 'PAID' CHECK (payment_status IN ('PENDING', 'PAID', 'FAILED', 'REFUNDED')),
  purchased_at    TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

-- 9. User Game Library (Owned Digital Licenses)
CREATE TABLE IF NOT EXISTS user_libraries (
  user_id      VARCHAR(50) NOT NULL REFERENCES users(user_id) ON DELETE CASCADE,
  game_id      VARCHAR(50) NOT NULL REFERENCES games(game_id) ON DELETE CASCADE,
  order_id     VARCHAR(50) REFERENCES orders(order_id) ON DELETE SET NULL,
  status       VARCHAR(30) NOT NULL DEFAULT 'Ready',
  purchased_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (user_id, game_id)
);

-- ============================================================================
-- Indexes for Query Performance
-- ============================================================================
CREATE INDEX IF NOT EXISTS idx_email_verifications_email_sent ON email_verifications (email, last_sent_at DESC);
CREATE INDEX IF NOT EXISTS idx_email_verifications_user_id    ON email_verifications (user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_games_publisher_id             ON games (publisher_id);
CREATE INDEX IF NOT EXISTS idx_games_category                 ON games (category);
CREATE INDEX IF NOT EXISTS idx_games_price                    ON games (price);
CREATE INDEX IF NOT EXISTS idx_games_is_featured              ON games (is_featured) WHERE is_featured = TRUE;
CREATE INDEX IF NOT EXISTS idx_reviews_game_id                ON reviews (game_id);
CREATE INDEX IF NOT EXISTS idx_reviews_user_id                ON reviews (user_id);
CREATE INDEX IF NOT EXISTS idx_wishlists_user_added           ON wishlists (user_id, added_at DESC);
CREATE INDEX IF NOT EXISTS idx_orders_user_purchased          ON orders (user_id, purchased_at DESC);
CREATE INDEX IF NOT EXISTS idx_user_libraries_user_id         ON user_libraries (user_id, purchased_at DESC);
