-- ============================================================================
-- Sunib Game Store — Exact PostgreSQL Schema (Synced from Neon `neondb`)
-- Includes all 14 tables, defaults, constraints, functions, procedures,
-- and triggers currently deployed in Neon.
-- ============================================================================

-- 1. Users
CREATE TABLE IF NOT EXISTS user_table (
  user_id          VARCHAR(50)  PRIMARY KEY,
  username         VARCHAR(50)  NOT NULL UNIQUE,
  user_fullname    VARCHAR(150) NOT NULL,
  user_email       VARCHAR(100) NOT NULL UNIQUE,
  user_phone       VARCHAR(30),
  user_gender      CHAR(1)      CHECK (user_gender IN ('M', 'F')),
  user_dob         DATE         NOT NULL,
  user_password    VARCHAR(255) NOT NULL,
  user_country     VARCHAR(50)  DEFAULT 'Indonesia',
  user_avatar_path VARCHAR(255) NOT NULL DEFAULT '/assets/images/defaults/default-avatar.png',
  user_created_at  TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- 2. Publishers / Studios
CREATE TABLE IF NOT EXISTS publisher (
  publisher_id          VARCHAR(50)  PRIMARY KEY,
  publisher_name        VARCHAR(100) NOT NULL,
  publisher_email       VARCHAR(100) NOT NULL UNIQUE,
  publisher_website     VARCHAR(100),
  publisher_province    VARCHAR(100) NOT NULL,
  publisher_desc        TEXT,
  publisher_logo_path   VARCHAR(255) NOT NULL DEFAULT '/assets/images/defaults/default-publisher-logo.png',
  publisher_banner_path VARCHAR(255) NOT NULL DEFAULT '/assets/images/defaults/default-publisher-banner.jpg'
);

-- 3. Categories
CREATE TABLE IF NOT EXISTS category (
  category_id         VARCHAR(50)  PRIMARY KEY,
  category_name       VARCHAR(100) NOT NULL UNIQUE,
  category_image_path VARCHAR(255) NOT NULL DEFAULT '/assets/images/defaults/default-category.png'
);

-- 4. Games Catalog
CREATE TABLE IF NOT EXISTS game (
  game_id      VARCHAR(50)    PRIMARY KEY,
  publisher_id VARCHAR(50)    NOT NULL,
  game_title   VARCHAR(100)   NOT NULL,
  game_desc    TEXT           NOT NULL,
  game_price   NUMERIC(12, 2) NOT NULL CHECK (game_price >= 0),
  release_date DATE           NOT NULL,
  CONSTRAINT fk_game_publisher
    FOREIGN KEY (publisher_id) REFERENCES publisher(publisher_id)
    ON UPDATE CASCADE ON DELETE RESTRICT
);

-- 5. Game <-> Category (Many-to-Many Junction)
CREATE TABLE IF NOT EXISTS game_category (
  game_id     VARCHAR(50) NOT NULL,
  category_id VARCHAR(50) NOT NULL,
  PRIMARY KEY (game_id, category_id),
  CONSTRAINT fk_gc_game
    FOREIGN KEY (game_id) REFERENCES game(game_id)
    ON UPDATE CASCADE ON DELETE CASCADE,
  CONSTRAINT fk_gc_category
    FOREIGN KEY (category_id) REFERENCES category(category_id)
    ON UPDATE CASCADE ON DELETE RESTRICT
);

-- 6. Game Images (Gallery & Thumbnail)
CREATE TABLE IF NOT EXISTS game_image (
  image_id      VARCHAR(50)  PRIMARY KEY,
  game_id       VARCHAR(50)  NOT NULL,
  image_path    VARCHAR(255) NOT NULL DEFAULT '/assets/images/defaults/default-game-cover.jpg',
  display_order INTEGER      NOT NULL CHECK (display_order >= 1 AND display_order <= 5),
  is_thumbnail  BOOLEAN      NOT NULL DEFAULT FALSE,
  UNIQUE (game_id, display_order),
  CONSTRAINT fk_image_game
    FOREIGN KEY (game_id) REFERENCES game(game_id)
    ON UPDATE CASCADE ON DELETE CASCADE
);

-- 7. PC Minimum System Requirements (1:1 with Game)
CREATE TABLE IF NOT EXISTS system_requirement (
  requirement_id VARCHAR(50)  PRIMARY KEY,
  game_id        VARCHAR(50)  NOT NULL UNIQUE,
  req_os         VARCHAR(100) NOT NULL,
  req_ram        VARCHAR(50)  NOT NULL,
  req_gpu        VARCHAR(100) NOT NULL,
  req_processor  VARCHAR(100) NOT NULL,
  req_storage    VARCHAR(50)  NOT NULL,
  CONSTRAINT fk_req_game
    FOREIGN KEY (game_id) REFERENCES game(game_id)
    ON UPDATE CASCADE ON DELETE CASCADE
);

-- 8. Promo Banners & Discounts
CREATE TABLE IF NOT EXISTS promo_banner (
  promo_id         VARCHAR(50)  PRIMARY KEY,
  game_id          VARCHAR(50),
  promo_title      VARCHAR(100) NOT NULL,
  promo_image_path VARCHAR(255) NOT NULL DEFAULT '/assets/images/defaults/default-promo-banner.jpg',
  discount_percent INTEGER      NOT NULL DEFAULT 0 CHECK (discount_percent >= 0 AND discount_percent <= 100),
  display_order    INTEGER      NOT NULL CHECK (display_order >= 1 AND display_order <= 10),
  is_active        BOOLEAN      NOT NULL DEFAULT TRUE,
  start_date       DATE         NOT NULL,
  end_date         DATE         NOT NULL,
  CONSTRAINT fk_promo_game
    FOREIGN KEY (game_id) REFERENCES game(game_id)
    ON UPDATE CASCADE ON DELETE SET NULL
);

-- 9. Payment Methods
CREATE TABLE IF NOT EXISTS payment_method (
  method_id        VARCHAR(50)  PRIMARY KEY,
  method_name      VARCHAR(50)  NOT NULL UNIQUE,
  method_logo_path VARCHAR(255) NOT NULL DEFAULT '/assets/images/defaults/default-payment.png',
  is_active        BOOLEAN      NOT NULL DEFAULT TRUE
);

-- 10. User Wishlists
CREATE TABLE IF NOT EXISTS wishlist (
  wishlist_id       VARCHAR(50) PRIMARY KEY,
  user_id           VARCHAR(50) NOT NULL,
  game_id           VARCHAR(50) NOT NULL,
  wishlist_added_at TIMESTAMP   NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE (user_id, game_id),
  CONSTRAINT fk_wishlist_user
    FOREIGN KEY (user_id) REFERENCES user_table(user_id)
    ON UPDATE CASCADE ON DELETE CASCADE,
  CONSTRAINT fk_wishlist_game
    FOREIGN KEY (game_id) REFERENCES game(game_id)
    ON UPDATE CASCADE ON DELETE CASCADE
);

-- 11. Orders
CREATE TABLE IF NOT EXISTS order_table (
  order_id     VARCHAR(50)    PRIMARY KEY,
  user_id      VARCHAR(50)    NOT NULL,
  game_id      VARCHAR(50)    NOT NULL,
  ordered_at   TIMESTAMP      NOT NULL DEFAULT CURRENT_TIMESTAMP,
  total_amount NUMERIC(12, 2) NOT NULL CHECK (total_amount >= 0),
  order_status VARCHAR(50)    NOT NULL CHECK (order_status IN ('Pending', 'Completed', 'Cancelled')),
  CONSTRAINT fk_order_user
    FOREIGN KEY (user_id) REFERENCES user_table(user_id)
    ON UPDATE CASCADE ON DELETE RESTRICT,
  CONSTRAINT fk_order_game
    FOREIGN KEY (game_id) REFERENCES game(game_id)
    ON UPDATE CASCADE ON DELETE RESTRICT
);

-- 12. Payments (1:1 with Order)
CREATE TABLE IF NOT EXISTS payment (
  payment_id     VARCHAR(50) PRIMARY KEY,
  order_id       VARCHAR(50) NOT NULL UNIQUE,
  method_id      VARCHAR(50) NOT NULL,
  paid_at        TIMESTAMP   NOT NULL DEFAULT CURRENT_TIMESTAMP,
  payment_status VARCHAR(50) NOT NULL CHECK (payment_status IN ('Pending', 'Success', 'Failed')),
  CONSTRAINT fk_payment_order
    FOREIGN KEY (order_id) REFERENCES order_table(order_id)
    ON UPDATE CASCADE ON DELETE CASCADE,
  CONSTRAINT fk_payment_method
    FOREIGN KEY (method_id) REFERENCES payment_method(method_id)
    ON UPDATE CASCADE ON DELETE RESTRICT
);

-- 13. Owned Game Library
CREATE TABLE IF NOT EXISTS game_library (
  library_id       VARCHAR(50) PRIMARY KEY,
  user_id          VARCHAR(50) NOT NULL,
  game_id          VARCHAR(50) NOT NULL,
  library_added_at TIMESTAMP   NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE (user_id, game_id),
  CONSTRAINT fk_library_user
    FOREIGN KEY (user_id) REFERENCES user_table(user_id)
    ON UPDATE CASCADE ON DELETE CASCADE,
  CONSTRAINT fk_library_game
    FOREIGN KEY (game_id) REFERENCES game(game_id)
    ON UPDATE CASCADE ON DELETE RESTRICT
);

-- 14. Community Reviews (One review per user per game; owners only via trigger)
CREATE TABLE IF NOT EXISTS review (
  review_id         VARCHAR(50) PRIMARY KEY,
  user_id           VARCHAR(50) NOT NULL,
  game_id           VARCHAR(50) NOT NULL,
  review_star       INTEGER     NOT NULL CHECK (review_star >= 1 AND review_star <= 5),
  review_content    TEXT,
  review_created_at TIMESTAMP   NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE (user_id, game_id),
  CONSTRAINT fk_review_user
    FOREIGN KEY (user_id) REFERENCES user_table(user_id)
    ON UPDATE CASCADE ON DELETE CASCADE,
  CONSTRAINT fk_review_game
    FOREIGN KEY (game_id) REFERENCES game(game_id)
    ON UPDATE CASCADE ON DELETE CASCADE
);

-- ============================================================================
-- Functions
-- ============================================================================

CREATE OR REPLACE FUNCTION public.fn_calculate_price_with_tax(
  p_base_price numeric,
  p_discount_percent integer DEFAULT 0,
  p_tax_rate numeric DEFAULT 0.11
)
RETURNS numeric
LANGUAGE plpgsql
AS $function$
DECLARE
    v_discounted_price DECIMAL(12,2);
    v_final_price DECIMAL(12,2);
BEGIN
    IF p_base_price <= 0 THEN
        RETURN 0.00;
    END IF;

    v_discounted_price := p_base_price - (p_base_price * COALESCE(p_discount_percent, 0) / 100.0);
    v_final_price := v_discounted_price + (v_discounted_price * p_tax_rate);

    RETURN ROUND(v_final_price, 2);
END;
$function$;

CREATE OR REPLACE FUNCTION public.fn_check_user_owns_game(
  p_user_id character varying,
  p_game_id character varying
)
RETURNS boolean
LANGUAGE plpgsql
AS $function$
BEGIN
    RETURN EXISTS (
        SELECT 1
        FROM game_library
        WHERE user_id = p_user_id
          AND game_id = p_game_id
    );
END;
$function$;

CREATE OR REPLACE FUNCTION public.fn_get_active_game_discount(
  p_game_id character varying
)
RETURNS integer
LANGUAGE plpgsql
AS $function$
DECLARE
    v_discount INT;
BEGIN
    SELECT COALESCE(MAX(discount_percent), 0)
    INTO v_discount
    FROM promo_banner
    WHERE game_id = p_game_id
      AND is_active = TRUE
      AND CURRENT_DATE BETWEEN start_date AND end_date;

    RETURN v_discount;
END;
$function$;

CREATE OR REPLACE FUNCTION public.fn_get_game_rating_summary(
  p_game_id character varying
)
RETURNS TABLE(avg_rating numeric, total_reviews bigint)
LANGUAGE plpgsql
AS $function$
BEGIN
    RETURN QUERY
    SELECT
        COALESCE(ROUND(AVG(review_star)::NUMERIC, 2), 0.00) AS avg_rating,
        COUNT(review_id) AS total_reviews
    FROM review
    WHERE game_id = p_game_id;
END;
$function$;

CREATE OR REPLACE FUNCTION public.fn_get_user_age(
  p_user_id character varying
)
RETURNS integer
LANGUAGE plpgsql
AS $function$
DECLARE
    v_dob DATE;
BEGIN
    SELECT user_dob INTO v_dob
    FROM user_table
    WHERE user_id = p_user_id;

    IF v_dob IS NULL THEN
        RETURN NULL;
    END IF;

    RETURN EXTRACT(YEAR FROM AGE(CURRENT_DATE, v_dob))::INT;
END;
$function$;

-- ============================================================================
-- Stored Procedures
-- ============================================================================

CREATE OR REPLACE PROCEDURE public.sp_register_user(
  IN p_user_id character varying,
  IN p_username character varying,
  IN p_fullname character varying,
  IN p_email character varying,
  IN p_phone character varying,
  IN p_gender character,
  IN p_dob date,
  IN p_password_hash character varying,
  IN p_country character varying DEFAULT 'Indonesia'::character varying,
  IN p_avatar_path character varying DEFAULT NULL::character varying
)
LANGUAGE plpgsql
AS $procedure$
BEGIN
    IF EXISTS (SELECT 1 FROM user_table WHERE username = p_username) THEN
        RAISE EXCEPTION 'Username % sudah digunakan.', p_username;
    END IF;

    IF EXISTS (SELECT 1 FROM user_table WHERE user_email = p_email) THEN
        RAISE EXCEPTION 'Email % sudah terdaftar.', p_email;
    END IF;

    INSERT INTO user_table (
        user_id, username, user_fullname, user_email, user_phone,
        user_gender, user_dob, user_password, user_country, user_avatar_path
    ) VALUES (
        p_user_id, p_username, p_fullname, p_email, p_phone,
        p_gender, p_dob, p_password_hash, COALESCE(NULLIF(TRIM(p_country), ''), 'Indonesia'), p_avatar_path
    );
END;
$procedure$;

CREATE OR REPLACE PROCEDURE public.sp_update_user_profile(
  IN p_user_id character varying,
  IN p_fullname character varying,
  IN p_phone character varying,
  IN p_country character varying,
  IN p_avatar_path character varying DEFAULT NULL::character varying
)
LANGUAGE plpgsql
AS $procedure$
BEGIN
    UPDATE user_table
    SET user_fullname = COALESCE(NULLIF(TRIM(p_fullname), ''), user_fullname),
        user_phone = COALESCE(NULLIF(TRIM(p_phone), ''), user_phone),
        user_country = COALESCE(NULLIF(TRIM(p_country), ''), user_country),
        user_avatar_path = CASE
            WHEN p_avatar_path IS NOT NULL THEN p_avatar_path
            ELSE user_avatar_path
        END
    WHERE user_id = p_user_id;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Pengguna dengan ID % tidak ditemukan.', p_user_id;
    END IF;
END;
$procedure$;

CREATE OR REPLACE PROCEDURE public.sp_toggle_wishlist(
  IN p_wishlist_id character varying,
  IN p_user_id character varying,
  IN p_game_id character varying
)
LANGUAGE plpgsql
AS $procedure$
BEGIN
    IF fn_check_user_owns_game(p_user_id, p_game_id) THEN
        RAISE EXCEPTION 'Game sudah ada di dalam library pengguna.';
    END IF;

    IF EXISTS (SELECT 1 FROM wishlist WHERE user_id = p_user_id AND game_id = p_game_id) THEN
        DELETE FROM wishlist
        WHERE user_id = p_user_id AND game_id = p_game_id;
    ELSE
        INSERT INTO wishlist (wishlist_id, user_id, game_id)
        VALUES (p_wishlist_id, p_user_id, p_game_id);
    END IF;
END;
$procedure$;

CREATE OR REPLACE PROCEDURE public.sp_checkout_and_pay(
  IN p_order_id character varying,
  IN p_payment_id character varying,
  IN p_user_id character varying,
  IN p_game_id character varying,
  IN p_method_id character varying
)
LANGUAGE plpgsql
AS $procedure$
DECLARE
    v_method_active BOOLEAN;
BEGIN
    IF fn_check_user_owns_game(p_user_id, p_game_id) THEN
        RAISE EXCEPTION 'Pembelian dibatalkan karena game sudah dimiliki oleh pengguna.';
    END IF;

    SELECT is_active INTO v_method_active
    FROM payment_method
    WHERE method_id = p_method_id;

    IF v_method_active IS DISTINCT FROM TRUE THEN
        RAISE EXCEPTION 'Metode pembayaran tidak tersedia atau sedang nonaktif.';
    END IF;

    INSERT INTO order_table (order_id, user_id, game_id, order_status)
    VALUES (p_order_id, p_user_id, p_game_id, 'Pending');

    INSERT INTO payment (payment_id, order_id, method_id, payment_status)
    VALUES (p_payment_id, p_order_id, p_method_id, 'Success');
END;
$procedure$;

CREATE OR REPLACE PROCEDURE public.sp_submit_or_update_review(
  IN p_review_id character varying,
  IN p_user_id character varying,
  IN p_game_id character varying,
  IN p_star integer,
  IN p_content text
)
LANGUAGE plpgsql
AS $procedure$
BEGIN
    IF NOT fn_check_user_owns_game(p_user_id, p_game_id) THEN
        RAISE EXCEPTION 'Ulasan ditolak karena pengguna belum memiliki game ini.';
    END IF;

    INSERT INTO review (review_id, user_id, game_id, review_star, review_content)
    VALUES (p_review_id, p_user_id, p_game_id, p_star, p_content)
    ON CONFLICT (user_id, game_id)
    DO UPDATE SET
        review_star = EXCLUDED.review_star,
        review_content = EXCLUDED.review_content,
        review_created_at = CURRENT_TIMESTAMP;
END;
$procedure$;

-- ============================================================================
-- Trigger Functions & Triggers
-- ============================================================================

CREATE OR REPLACE FUNCTION public.trg_fn_enforce_default_images()
RETURNS trigger
LANGUAGE plpgsql
AS $function$
BEGIN
    IF TG_TABLE_NAME = 'user_table' THEN
        IF NEW.user_avatar_path IS NULL OR TRIM(NEW.user_avatar_path) = '' THEN
            NEW.user_avatar_path := '/assets/images/defaults/default-avatar.png';
        END IF;

    ELSIF TG_TABLE_NAME = 'publisher' THEN
        IF NEW.publisher_logo_path IS NULL OR TRIM(NEW.publisher_logo_path) = '' THEN
            NEW.publisher_logo_path := '/assets/images/defaults/default-publisher-logo.png';
        END IF;
        IF NEW.publisher_banner_path IS NULL OR TRIM(NEW.publisher_banner_path) = '' THEN
            NEW.publisher_banner_path := '/assets/images/defaults/default-publisher-banner.jpg';
        END IF;

    ELSIF TG_TABLE_NAME = 'category' THEN
        IF NEW.category_image_path IS NULL OR TRIM(NEW.category_image_path) = '' THEN
            NEW.category_image_path := '/assets/images/defaults/default-category.png';
        END IF;

    ELSIF TG_TABLE_NAME = 'game_image' THEN
        IF NEW.image_path IS NULL OR TRIM(NEW.image_path) = '' THEN
            NEW.image_path := '/assets/images/defaults/default-game-cover.png';
        END IF;

    ELSIF TG_TABLE_NAME = 'promo_banner' THEN
        IF NEW.promo_image_path IS NULL OR TRIM(NEW.promo_image_path) = '' THEN
            NEW.promo_image_path := '/assets/images/defaults/default-promo-banner.png';
        END IF;

    ELSIF TG_TABLE_NAME = 'payment_method' THEN
        IF NEW.method_logo_path IS NULL OR TRIM(NEW.method_logo_path) = '' THEN
            NEW.method_logo_path := '/assets/images/defaults/default-payment.png';
        END IF;
    END IF;

    RETURN NEW;
END;
$function$;

CREATE OR REPLACE FUNCTION public.trg_fn_create_default_game_cover()
RETURNS trigger
LANGUAGE plpgsql
AS $function$
BEGIN
    INSERT INTO game_image (image_id, game_id, image_path, display_order, is_thumbnail)
    VALUES (
        'IMG_DEF_' || NEW.game_id,
        NEW.game_id,
        '/assets/images/defaults/default-game-cover.png',
        1,
        TRUE
    )
    ON CONFLICT DO NOTHING;

    RETURN NEW;
END;
$function$;

CREATE OR REPLACE FUNCTION public.trg_fn_single_game_thumbnail()
RETURNS trigger
LANGUAGE plpgsql
AS $function$
BEGIN
    IF NEW.is_thumbnail = TRUE THEN
        UPDATE game_image
        SET is_thumbnail = FALSE
        WHERE game_id = NEW.game_id
          AND image_id <> NEW.image_id
          AND is_thumbnail = TRUE;
    END IF;

    RETURN NEW;
END;
$function$;

CREATE OR REPLACE FUNCTION public.trg_fn_calculate_order_total()
RETURNS trigger
LANGUAGE plpgsql
AS $function$
DECLARE
    v_base_price DECIMAL(12,2);
    v_discount INT;
BEGIN
    SELECT game_price INTO v_base_price
    FROM game
    WHERE game_id = NEW.game_id;

    IF v_base_price IS NULL THEN
        RAISE EXCEPTION 'Game dengan ID % tidak ditemukan.', NEW.game_id;
    END IF;

    v_discount := fn_get_active_game_discount(NEW.game_id);
    NEW.total_amount := fn_calculate_price_with_tax(v_base_price, v_discount, 0.11);

    RETURN NEW;
END;
$function$;

CREATE OR REPLACE FUNCTION public.trg_fn_process_successful_payment()
RETURNS trigger
LANGUAGE plpgsql
AS $function$
DECLARE
    v_user_id VARCHAR(50);
    v_game_id VARCHAR(50);
BEGIN
    IF NEW.payment_status = 'Success' THEN
        SELECT user_id, game_id
        INTO v_user_id, v_game_id
        FROM order_table
        WHERE order_id = NEW.order_id;

        UPDATE order_table
        SET order_status = 'Completed'
        WHERE order_id = NEW.order_id;

        INSERT INTO game_library (library_id, user_id, game_id, library_added_at)
        VALUES (
            'LIB_' || NEW.order_id,
            v_user_id,
            v_game_id,
            CURRENT_TIMESTAMP
        )
        ON CONFLICT (user_id, game_id) DO NOTHING;

        DELETE FROM wishlist
        WHERE user_id = v_user_id
          AND game_id = v_game_id;
    END IF;

    RETURN NEW;
END;
$function$;

CREATE OR REPLACE FUNCTION public.trg_fn_validate_review_ownership()
RETURNS trigger
LANGUAGE plpgsql
AS $function$
BEGIN
    IF NOT fn_check_user_owns_game(NEW.user_id, NEW.game_id) THEN
        RAISE EXCEPTION 'Pengguna belum memiliki game ini sehingga tidak dapat mengirim ulasan.';
    END IF;

    RETURN NEW;
END;
$function$;

-- Trigger Bindings
DROP TRIGGER IF EXISTS trg_user_default_image ON user_table;
CREATE TRIGGER trg_user_default_image
  BEFORE INSERT OR UPDATE ON user_table
  FOR EACH ROW EXECUTE FUNCTION trg_fn_enforce_default_images();

DROP TRIGGER IF EXISTS trg_publisher_default_image ON publisher;
CREATE TRIGGER trg_publisher_default_image
  BEFORE INSERT OR UPDATE ON publisher
  FOR EACH ROW EXECUTE FUNCTION trg_fn_enforce_default_images();

DROP TRIGGER IF EXISTS trg_category_default_image ON category;
CREATE TRIGGER trg_category_default_image
  BEFORE INSERT OR UPDATE ON category
  FOR EACH ROW EXECUTE FUNCTION trg_fn_enforce_default_images();

DROP TRIGGER IF EXISTS trg_after_game_insert_cover ON game;
CREATE TRIGGER trg_after_game_insert_cover
  AFTER INSERT ON game
  FOR EACH ROW EXECUTE FUNCTION trg_fn_create_default_game_cover();

DROP TRIGGER IF EXISTS trg_game_image_default ON game_image;
CREATE TRIGGER trg_game_image_default
  BEFORE INSERT OR UPDATE ON game_image
  FOR EACH ROW EXECUTE FUNCTION trg_fn_enforce_default_images();

DROP TRIGGER IF EXISTS trg_before_game_image_thumbnail ON game_image;
CREATE TRIGGER trg_before_game_image_thumbnail
  BEFORE INSERT OR UPDATE ON game_image
  FOR EACH ROW EXECUTE FUNCTION trg_fn_single_game_thumbnail();

DROP TRIGGER IF EXISTS trg_promo_default_image ON promo_banner;
CREATE TRIGGER trg_promo_default_image
  BEFORE INSERT OR UPDATE ON promo_banner
  FOR EACH ROW EXECUTE FUNCTION trg_fn_enforce_default_images();

DROP TRIGGER IF EXISTS trg_payment_method_default_image ON payment_method;
CREATE TRIGGER trg_payment_method_default_image
  BEFORE INSERT OR UPDATE ON payment_method
  FOR EACH ROW EXECUTE FUNCTION trg_fn_enforce_default_images();

DROP TRIGGER IF EXISTS trg_before_order_insert ON order_table;
CREATE TRIGGER trg_before_order_insert
  BEFORE INSERT ON order_table
  FOR EACH ROW EXECUTE FUNCTION trg_fn_calculate_order_total();

DROP TRIGGER IF EXISTS trg_after_payment_success ON payment;
CREATE TRIGGER trg_after_payment_success
  AFTER INSERT OR UPDATE ON payment
  FOR EACH ROW EXECUTE FUNCTION trg_fn_process_successful_payment();

DROP TRIGGER IF EXISTS trg_before_review_insert ON review;
CREATE TRIGGER trg_before_review_insert
  BEFORE INSERT ON review
  FOR EACH ROW EXECUTE FUNCTION trg_fn_validate_review_ownership();

-- ============================================================================
-- Backend Auth / OTP & Admin Role Support (Applied on Neon `neondb`)
-- ============================================================================
ALTER TABLE user_table
  ADD COLUMN IF NOT EXISTS user_role   VARCHAR(20) NOT NULL DEFAULT 'USER' CHECK (user_role IN ('USER', 'ADMIN')),
  ADD COLUMN IF NOT EXISTS is_verified BOOLEAN     NOT NULL DEFAULT FALSE;

CREATE TABLE IF NOT EXISTS email_verification (
  verification_id SERIAL       PRIMARY KEY,
  user_id         VARCHAR(50)  NOT NULL REFERENCES user_table(user_id) ON UPDATE CASCADE ON DELETE CASCADE,
  email           VARCHAR(100) NOT NULL,
  code            VARCHAR(6)   NOT NULL,
  expires_at      TIMESTAMPTZ  NOT NULL,
  last_sent_at    TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
  is_used         BOOLEAN      NOT NULL DEFAULT FALSE,
  created_at      TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_email_verification_email_sent
  ON email_verification (email, last_sent_at DESC);

CREATE TABLE IF NOT EXISTS user_session (
  session_id  VARCHAR(64) PRIMARY KEY,
  user_id     VARCHAR(50) NOT NULL REFERENCES user_table(user_id) ON UPDATE CASCADE ON DELETE CASCADE,
  is_verified BOOLEAN     NOT NULL DEFAULT FALSE,
  expires_at  TIMESTAMPTZ NOT NULL,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_user_session_user_id
  ON user_session (user_id);
