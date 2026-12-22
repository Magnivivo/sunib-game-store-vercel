import { TestServerHelper } from './helpers/test-server.helper.js';

describe('Module 3b–3e: Community Reviews (/api/games/:gameId/reviews)', () => {
  const helper = new TestServerHelper();

  beforeAll(async () => {
    await helper.start();
  });

  afterAll(async () => {
    await helper.stop();
  });

  beforeEach(() => {
    helper.db.seed();
  });

  describe('GET /api/games/:gameId/reviews', () => {
    it('returns average rating, total review count, and reviews list', async () => {
      const res = await helper.request('/api/games/gm_03/reviews');
      expect(res.status).toBe(200);
      expect(res.json).toEqual({
        success: true,
        data: {
          averageRating: 4,
          totalReviews: 1,
          reviews: [
            {
              reviewId: 'rev_02',
              username: 'janesmith',
              rating: 4,
              comment: 'Grafik mantap.',
              createdAt: '2026-11-28',
            },
          ],
        },
      });
    });

    it('returns 404 Not Found when game does not exist', async () => {
      const res = await helper.request('/api/games/gm_999/reviews');
      expect(res.status).toBe(404);
      expect(res.json).toEqual({
        success: false,
        message: 'Game not found.',
      });
    });
  });

  describe('POST /api/games/:gameId/reviews', () => {
    it('returns 401 Unauthorized when not authenticated', async () => {
      const res = await helper.request('/api/games/gm_03/reviews', {
        method: 'POST',
        body: { rating: 5, comment: 'Great game!' },
      });
      expect(res.status).toBe(401);
    });

    it('returns 400 Bad Request when rating is outside 1–5', async () => {
      const token = await helper.loginAsUser();
      const res = await helper.request('/api/games/gm_03/reviews', {
        method: 'POST',
        token,
        body: { rating: 6, comment: 'Invalid rating' },
      });
      expect(res.status).toBe(400);
      expect(res.json).toEqual({
        success: false,
        message: 'Rating must be between 1 and 5.',
      });
    });

    it('returns 403 Forbidden when user does not own the game', async () => {
      const token = await helper.loginAsUser();
      const res = await helper.request('/api/games/gm_03/reviews', {
        method: 'POST',
        token,
        body: { rating: 5, comment: 'Trying to review unowned game' },
      });
      expect(res.status).toBe(403);
      expect(res.json).toEqual({
        success: false,
        message: 'You must own this game in your library before posting a review.',
      });
    });

    it('returns 201 Created for an owned game and prevents duplicate review with 409 Conflict', async () => {
      const token = await helper.loginAsUser();
      helper.db.libraries.push({
        library_id: 'LIB_test_gm03',
        user_id: 'usr_01',
        game_id: 'gm_03',
        library_added_at: '2026-12-22',
      });

      const created = await helper.request('/api/games/gm_03/reviews', {
        method: 'POST',
        token,
        body: { rating: 5, comment: 'Game sangat seru!' },
      });
      expect(created.status).toBe(201);
      expect(created.json.success).toBe(true);
      expect(created.json.message).toBe('Review posted successfully.');
      expect(created.json.data).toMatchObject({
        gameId: 'gm_03',
        username: 'johndoe',
        rating: 5,
        comment: 'Game sangat seru!',
      });

      const duplicate = await helper.request('/api/games/gm_03/reviews', {
        method: 'POST',
        token,
        body: { rating: 4, comment: 'Second review attempt' },
      });
      expect(duplicate.status).toBe(409);
      expect(duplicate.json).toEqual({
        success: false,
        message: 'You have already reviewed this game.',
      });
    });
  });

  describe('PUT & DELETE /api/games/:gameId/reviews/:reviewId', () => {
    it('forbids editing or deleting another user review (403)', async () => {
      const token = await helper.loginAsUser();

      const editOthers = await helper.request('/api/games/gm_03/reviews/rev_02', {
        method: 'PUT',
        token,
        body: { rating: 1, comment: 'Unauthorized edit' },
      });
      expect(editOthers.status).toBe(403);
      expect(editOthers.json).toEqual({
        success: false,
        message: 'You can only edit your own review.',
      });

      const deleteOthers = await helper.request('/api/games/gm_03/reviews/rev_02', {
        method: 'DELETE',
        token,
      });
      expect(deleteOthers.status).toBe(403);
      expect(deleteOthers.json).toEqual({
        success: false,
        message: 'Review not found or unauthorized.',
      });
    });

    it('allows editing and deleting own review', async () => {
      const token = await helper.loginAsUser();

      const updated = await helper.request('/api/games/gm_01/reviews/rev_01', {
        method: 'PUT',
        token,
        body: { rating: 5, comment: 'Updated: Gameplay dan grafik sangat mantap!' },
      });
      expect(updated.status).toBe(200);
      expect(updated.json).toEqual({
        success: true,
        message: 'Review updated successfully.',
        data: {
          reviewId: 'rev_01',
          rating: 5,
          comment: 'Updated: Gameplay dan grafik sangat mantap!',
        },
      });

      const deleted = await helper.request('/api/games/gm_01/reviews/rev_01', {
        method: 'DELETE',
        token,
      });
      expect(deleted.status).toBe(200);
      expect(deleted.json).toEqual({
        success: true,
        message: 'Review deleted successfully.',
      });

      const deleteAgain = await helper.request('/api/games/gm_01/reviews/rev_01', {
        method: 'DELETE',
        token,
      });
      expect(deleteAgain.status).toBe(404);
    });
  });
});
