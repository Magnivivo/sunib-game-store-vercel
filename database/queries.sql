-- ============================================================================
-- Sunib Game Store — Reference & Testing SQL Queries
-- ============================================================================

-- 1. Browse games with publisher info, average rating, and review count
SELECT
  g.game_id,
  g.title,
  g.short_description,
  g.category,
  g.price,
  (g.price = 0) AS is_free,
  COALESCE(ROUND(AVG(r.rating)::numeric, 1), 0)::float AS average_rating,
  COUNT(r.review_id)::int AS review_count,
  p.publisher_id,
  p.name AS publisher_name,
  p.country AS publisher_country
FROM games g
JOIN publishers p ON p.publisher_id = g.publisher_id
LEFT JOIN reviews r ON r.game_id = g.game_id
GROUP BY g.game_id, p.publisher_id
ORDER BY average_rating DESC, g.created_at DESC;

-- 2. Get Featured Hero Game
SELECT g.*, p.publisher_id, p.name AS publisher_name, p.country AS publisher_country
FROM games g
JOIN publishers p ON p.publisher_id = g.publisher_id
WHERE g.is_featured = TRUE
ORDER BY g.updated_at DESC
LIMIT 1;

-- 3. Get Publishers with Published Titles Count
SELECT
  p.publisher_id,
  p.code,
  p.name,
  p.country,
  COUNT(g.game_id)::int AS published_titles_count
FROM publishers p
LEFT JOIN games g ON g.publisher_id = p.publisher_id
GROUP BY p.publisher_id
ORDER BY p.name ASC;

-- 4. Get User Wishlist with Subtotal
SELECT
  w.game_id,
  g.title,
  g.category,
  p.name AS publisher_name,
  p.country AS publisher_country,
  g.price,
  TO_CHAR(w.added_at, 'YYYY-MM-DD') AS added_at
FROM wishlists w
JOIN games g ON g.game_id = w.game_id
JOIN publishers p ON p.publisher_id = g.publisher_id
WHERE w.user_id = 'usr_01'
ORDER BY w.added_at DESC;

-- 5. Get User Library
SELECT
  ul.game_id,
  g.code,
  g.title,
  p.name AS publisher_name,
  p.country AS publisher_country,
  g.category,
  ul.status,
  TO_CHAR(ul.purchased_at, 'YYYY-MM-DD') AS purchased_at
FROM user_libraries ul
JOIN games g ON g.game_id = ul.game_id
JOIN publishers p ON p.publisher_id = g.publisher_id
WHERE ul.user_id = 'usr_01'
ORDER BY ul.purchased_at DESC;

-- 6. Get User Profile with Server-Computed Age
SELECT
  user_id,
  username,
  first_name,
  last_name,
  surname,
  email,
  phone,
  country,
  gender,
  TO_CHAR(date_of_birth, 'YYYY-MM-DD') AS date_of_birth,
  EXTRACT(YEAR FROM AGE(CURRENT_DATE, date_of_birth))::int AS computed_age,
  is_verified,
  TO_CHAR(created_at, 'YYYY-MM-DD') AS member_since
FROM users
WHERE user_id = 'usr_01';
