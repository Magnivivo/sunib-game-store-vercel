-- ============================================================================
-- Sunib Game Store — Seed Data
-- Default passwords:
--   johndoe / janesmith : password123
--   admin               : admin123
-- ============================================================================

-- 1. Users
INSERT INTO users (
  user_id, username, first_name, last_name, surname, email, phone, country,
  gender, date_of_birth, password_hash, role, is_verified, created_at
) VALUES
  (
    'usr_01', 'johndoe', 'John', 'Doe', 'Doe',
    'johndoe@sunib.ac.id', '+62 812-3456-7890', 'Indonesia',
    'M', '2002-05-14',
    '$2b$10$qBKiTHhAfBkQ7NoduJ/eZehEz2Banur6KPhzckCd.DFGWiwqpwdGq',
    'USER', TRUE, '2026-10-01T00:00:00Z'
  ),
  (
    'usr_02', 'janesmith', 'Jane', 'Smith', 'Smith',
    'janesmith@sunib.ac.id', '+62 813-9876-5432', 'Indonesia',
    'F', '2001-08-22',
    '$2b$10$qBKiTHhAfBkQ7NoduJ/eZehEz2Banur6KPhzckCd.DFGWiwqpwdGq',
    'USER', TRUE, '2026-10-10T00:00:00Z'
  ),
  (
    'usr_admin', 'admin', 'Sunib', 'Admin', 'Store',
    'admin@sunib.ac.id', '+62 811-0000-0001', 'Indonesia',
    'M', '1998-01-15',
    '$2b$10$/8aZ8JTTipSSKFNGrZaKGOYJ.wGoOCHSS08C.ZG6.hSnGoLvLIiCS',
    'ADMIN', TRUE, '2026-09-01T00:00:00Z'
  )
ON CONFLICT (user_id) DO NOTHING;

-- 2. Publishers
INSERT INTO publishers (
  publisher_id, code, name, country, website, contact_email, is_sdg8_partner
) VALUES
  ('pub_01', 'VL', 'Valve',   'USA',    'valve.com',   'contact@valve.com',   TRUE),
  ('pub_02', 'UB', 'Ubisoft', 'France', 'ubisoft.com', 'contact@ubisoft.com', TRUE),
  ('pub_03', 'CP', 'Capcom',  'Japan',  'capcom.com',  'contact@capcom.com',  TRUE)
ON CONFLICT (publisher_id) DO NOTHING;

-- 3. Games
INSERT INTO games (
  game_id, code, publisher_id, title, short_description, description,
  category, tags, license_type, price, is_featured, created_at
) VALUES
  (
    'gm_01', 'D2', 'pub_01', 'Dota 2', 'MOBA Game',
    'MOBA Game - Every day, millions of players worldwide enter battle as one of over a hundred Dota heroes in a 5v5 team clash.',
    'Action', ARRAY['Action', 'Multiplayer', 'MOBA'], 'PC DIGITAL LICENSE', 0, FALSE,
    '2026-10-05T00:00:00Z'
  ),
  (
    'gm_02', 'CS', 'pub_01', 'Counter-Strike 2', 'Tactical FPS Game',
    'Tactical FPS Game - Compete in precision team-based tactical matches powered by Source 2 with responsive gunplay and competitive matchmaking.',
    'Action', ARRAY['Action', 'FPS', 'Multiplayer'], 'PC DIGITAL LICENSE', 0, FALSE,
    '2026-10-12T00:00:00Z'
  ),
  (
    'gm_03', 'AC', 'pub_02', 'Assassins Creed', 'Action Adventure Game',
    'Action Adventure Game - Step into a richly detailed historical world crafted by Ubisoft with direct creator support and instant library delivery.',
    'Action', ARRAY['Action', 'Singleplayer'], 'PC DIGITAL LICENSE', 500000, TRUE,
    '2026-11-01T00:00:00Z'
  )
ON CONFLICT (game_id) DO NOTHING;

-- 4. System Requirements
INSERT INTO system_requirements (
  game_id, os, processor, ram, gpu, storage
) VALUES
  ('gm_01', 'Win 10',    'Intel i3', '8 GB RAM',  'NVIDIA GTX 660',  '60 GB available space'),
  ('gm_02', 'Win 10/11', 'Intel i5', '8 GB RAM',  'NVIDIA GTX 1050', '85 GB available space'),
  ('gm_03', 'Win 10/11', 'Intel i5', '16 GB RAM', 'NVIDIA GTX 1060', '100 GB available space')
ON CONFLICT (game_id) DO NOTHING;

-- 5. Reviews
INSERT INTO reviews (
  review_id, game_id, user_id, rating, comment, created_at
) VALUES
  ('rev_01', 'gm_01', 'usr_01', 5, 'Game sangat seru!', '2026-11-20T00:00:00Z'),
  ('rev_02', 'gm_03', 'usr_02', 4, 'Grafik mantap.',    '2026-11-28T00:00:00Z')
ON CONFLICT (review_id) DO NOTHING;

-- 6. Wishlists
INSERT INTO wishlists (user_id, game_id, added_at) VALUES
  ('usr_01', 'gm_03', '2026-12-01T00:00:00Z')
ON CONFLICT (user_id, game_id) DO NOTHING;

-- 7. Orders & User Libraries
INSERT INTO orders (
  order_id, user_id, game_id, game_title, publisher_name,
  license_price, platform_fee, amount_paid, payment_method, payment_details,
  payment_status, purchased_at
) VALUES
  (
    'ord_100', 'usr_01', 'gm_01', 'Dota 2', 'Valve',
    0, 0, 0, 'E_WALLET', '{"provider": "GOPAY"}'::jsonb,
    'PAID', '2026-11-15T00:00:00Z'
  )
ON CONFLICT (order_id) DO NOTHING;

INSERT INTO user_libraries (user_id, game_id, order_id, status, purchased_at) VALUES
  ('usr_01', 'gm_01', 'ord_100', 'Ready', '2026-11-15T00:00:00Z')
ON CONFLICT (user_id, game_id) DO NOTHING;
