-- ============================================================================
-- Sunib Game Store — Seed Data (Synced with Neon `neondb` Schema)
-- Default passwords:
--   johndoe / janesmith : password123
--   admin               : admin123
-- ============================================================================

-- 1. Users
INSERT INTO user_table (
  user_id, username, user_fullname, user_email, user_phone,
  user_gender, user_dob, user_password, user_country,
  user_role, is_verified, user_created_at
) VALUES
  (
    'usr_01', 'johndoe', 'John Doe',
    'johndoe@sunib.ac.id', '+62 812-3456-7890',
    'M', '2002-05-14',
    '$2b$10$qBKiTHhAfBkQ7NoduJ/eZehEz2Banur6KPhzckCd.DFGWiwqpwdGq',
    'Indonesia', 'USER', TRUE, '2026-10-01 00:00:00'
  ),
  (
    'usr_02', 'janesmith', 'Jane Smith',
    'janesmith@sunib.ac.id', '+62 813-9876-5432',
    'F', '2001-08-22',
    '$2b$10$qBKiTHhAfBkQ7NoduJ/eZehEz2Banur6KPhzckCd.DFGWiwqpwdGq',
    'Indonesia', 'USER', TRUE, '2026-10-10 00:00:00'
  ),
  (
    'usr_admin', 'admin', 'Sunib Admin Store',
    'admin@sunib.ac.id', '+62 811-0000-0001',
    'M', '1998-01-15',
    '$2b$10$/8aZ8JTTipSSKFNGrZaKGOYJ.wGoOCHSS08C.ZG6.hSnGoLvLIiCS',
    'Indonesia', 'ADMIN', TRUE, '2026-09-01 00:00:00'
  )
ON CONFLICT (user_id) DO NOTHING;

-- 2. Publishers
INSERT INTO publisher (
  publisher_id, publisher_name, publisher_email, publisher_website,
  publisher_province, publisher_desc
) VALUES
  ('pub_01', 'Valve',   'contact@valve.com',   'valve.com',   'USA',    'Creator of Dota 2 and Steam.'),
  ('pub_02', 'Ubisoft', 'contact@ubisoft.com', 'ubisoft.com', 'France', 'Global action-adventure studio.'),
  ('pub_03', 'Capcom',  'contact@capcom.com',  'capcom.com',  'Japan',  'Iconic action and RPG developer.')
ON CONFLICT (publisher_id) DO NOTHING;

-- 3. Categories
INSERT INTO category (category_id, category_name) VALUES
  ('cat_01', 'Action'),
  ('cat_02', 'RPG'),
  ('cat_03', 'Multiplayer'),
  ('cat_04', 'Singleplayer')
ON CONFLICT (category_id) DO NOTHING;

-- 4. Games
INSERT INTO game (
  game_id, publisher_id, game_title, game_desc, game_price, release_date
) VALUES
  (
    'gm_01', 'pub_01', 'Dota 2',
    'MOBA Game - Every day, millions of players worldwide enter battle as one of over a hundred Dota heroes in a 5v5 team clash.',
    0.00, '2026-10-05'
  ),
  (
    'gm_02', 'pub_01', 'Counter-Strike 2',
    'Tactical FPS Game - Compete in precision team-based tactical matches powered by Source 2 with responsive gunplay and competitive matchmaking.',
    0.00, '2026-10-12'
  ),
  (
    'gm_03', 'pub_02', 'Assassins Creed',
    'Action Adventure Game - Step into a richly detailed historical world crafted by Ubisoft with direct creator support and instant library delivery.',
    500000.00, '2026-11-01'
  )
ON CONFLICT (game_id) DO NOTHING;

-- 5. Game Categories
INSERT INTO game_category (game_id, category_id) VALUES
  ('gm_01', 'cat_01'),
  ('gm_01', 'cat_03'),
  ('gm_02', 'cat_01'),
  ('gm_02', 'cat_03'),
  ('gm_03', 'cat_01'),
  ('gm_03', 'cat_04')
ON CONFLICT (game_id, category_id) DO NOTHING;

-- 6. System Requirements
INSERT INTO system_requirement (
  requirement_id, game_id, req_os, req_processor, req_ram, req_gpu, req_storage
) VALUES
  ('req_01', 'gm_01', 'Win 10',    'Intel i3', '8 GB RAM',  'NVIDIA GTX 660',  '60 GB available space'),
  ('req_02', 'gm_02', 'Win 10/11', 'Intel i5', '8 GB RAM',  'NVIDIA GTX 1050', '85 GB available space'),
  ('req_03', 'gm_03', 'Win 10/11', 'Intel i5', '16 GB RAM', 'NVIDIA GTX 1060', '100 GB available space')
ON CONFLICT (requirement_id) DO NOTHING;

-- 7. Promo Banner (Featured Hero Game)
INSERT INTO promo_banner (
  promo_id, game_id, promo_title, discount_percent, display_order,
  is_active, start_date, end_date
) VALUES
  ('prm_01', 'gm_03', 'Featured: Assassins Creed', 0, 1, TRUE, '2026-01-01', '2027-12-31')
ON CONFLICT (promo_id) DO NOTHING;

-- 8. Payment Methods
INSERT INTO payment_method (method_id, method_name, is_active) VALUES
  ('MTD001', 'QRIS',                TRUE),
  ('MTD002', 'GoPay',               TRUE),
  ('MTD003', 'BCA Virtual Account', TRUE),
  ('MTD004', 'Credit Card',         TRUE),
  ('MTD005', 'Klaim Gratis',        TRUE)
ON CONFLICT (method_id) DO NOTHING;

-- 9. Orders, Payments & Game Library
INSERT INTO order_table (
  order_id, user_id, game_id, ordered_at, total_amount, order_status
) VALUES
  ('ord_100', 'usr_01', 'gm_01', '2026-11-15 00:00:00', 0.00, 'Completed')
ON CONFLICT (order_id) DO NOTHING;

INSERT INTO payment (
  payment_id, order_id, method_id, paid_at, payment_status
) VALUES
  ('pay_100', 'ord_100', 'MTD002', '2026-11-15 00:00:00', 'Success')
ON CONFLICT (payment_id) DO NOTHING;

INSERT INTO game_library (
  library_id, user_id, game_id, library_added_at
) VALUES
  ('lib_01', 'usr_01', 'gm_01', '2026-11-15 00:00:00')
ON CONFLICT (user_id, game_id) DO NOTHING;

-- 10. Wishlists
INSERT INTO wishlist (
  wishlist_id, user_id, game_id, wishlist_added_at
) VALUES
  ('wsh_01', 'usr_01', 'gm_03', '2026-12-01 00:00:00')
ON CONFLICT (user_id, game_id) DO NOTHING;

-- 11. Reviews (requires game ownership per trg_before_review_insert)
INSERT INTO review (
  review_id, user_id, game_id, review_star, review_content, review_created_at
) VALUES
  ('rev_01', 'usr_01', 'gm_01', 5, 'Game sangat seru!', '2026-11-20 00:00:00')
ON CONFLICT (review_id) DO NOTHING;
