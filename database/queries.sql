-- ============================================================================
-- Sunib Game Store — Reference & Testing SQL Queries (Synced with Neon Schema)
-- ============================================================================

-- 1. Browse games with publisher info, primary category, average rating, and review count
SELECT
  g.game_id,
  g.game_title AS title,
  LEFT(g.game_desc, 120) AS short_description,
  COALESCE(
    (
      SELECT c.category_name
      FROM game_category gc
      JOIN category c ON c.category_id = gc.category_id
      WHERE gc.game_id = g.game_id
      ORDER BY c.category_name ASC
      LIMIT 1
    ),
    'Uncategorized'
  ) AS category,
  g.game_price::float AS price,
  (g.game_price = 0) AS is_free,
  COALESCE(ROUND(AVG(r.review_star)::numeric, 1), 0)::float AS average_rating,
  COUNT(DISTINCT r.review_id)::int AS review_count,
  p.publisher_id,
  p.publisher_name,
  p.publisher_province AS publisher_country
FROM game g
JOIN publisher p ON p.publisher_id = g.publisher_id
LEFT JOIN review r ON r.game_id = g.game_id
GROUP BY g.game_id, p.publisher_id
ORDER BY average_rating DESC, g.release_date DESC;

-- 2. Get Featured Hero Game (from active promo_banner)
SELECT
  g.game_id,
  g.game_title AS title,
  g.game_desc AS description,
  g.game_price::float AS price,
  pb.promo_title,
  pb.discount_percent,
  p.publisher_id,
  p.publisher_name,
  p.publisher_province AS publisher_country
FROM promo_banner pb
JOIN game g ON g.game_id = pb.game_id
JOIN publisher p ON p.publisher_id = g.publisher_id
WHERE pb.is_active = TRUE
ORDER BY pb.display_order ASC
LIMIT 1;

-- 3. Get Publishers with Published Titles Count
SELECT
  p.publisher_id,
  p.publisher_name AS name,
  p.publisher_province AS country,
  COUNT(g.game_id)::int AS published_titles_count
FROM publisher p
LEFT JOIN game g ON g.publisher_id = p.publisher_id
GROUP BY p.publisher_id
ORDER BY p.publisher_name ASC;

-- 4. Get User Wishlist with Game & Publisher Info
SELECT
  w.game_id,
  g.game_title AS title,
  p.publisher_name,
  p.publisher_province AS publisher_country,
  g.game_price::float AS price,
  TO_CHAR(w.wishlist_added_at, 'YYYY-MM-DD') AS added_at
FROM wishlist w
JOIN game g ON g.game_id = w.game_id
JOIN publisher p ON p.publisher_id = g.publisher_id
WHERE w.user_id = 'USR001'
ORDER BY w.wishlist_added_at DESC;

-- 5. Get User Library
SELECT
  gl.game_id,
  g.game_title AS title,
  p.publisher_name,
  p.publisher_province AS publisher_country,
  TO_CHAR(gl.library_added_at, 'YYYY-MM-DD') AS purchased_at
FROM game_library gl
JOIN game g ON g.game_id = gl.game_id
JOIN publisher p ON p.publisher_id = g.publisher_id
WHERE gl.user_id = 'USR001'
ORDER BY gl.library_added_at DESC;

-- 6. Get User Profile with Server-Computed Age
SELECT
  user_id,
  username,
  user_fullname,
  user_email AS email,
  user_phone AS phone,
  user_country AS country,
  user_gender AS gender,
  TO_CHAR(user_dob, 'YYYY-MM-DD') AS date_of_birth,
  EXTRACT(YEAR FROM AGE(CURRENT_DATE, user_dob))::int AS computed_age,
  is_verified,
  user_role,
  TO_CHAR(user_created_at, 'YYYY-MM-DD') AS member_since
FROM user_table
WHERE user_id = 'USR001';
