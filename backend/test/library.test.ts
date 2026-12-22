import { TestServerHelper } from './helpers/test-server.helper.js';

describe('Module 7: My Game Library (/api/library)', () => {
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

  describe('GET /api/library', () => {
    it('returns 401 Unauthorized without Bearer token', async () => {
      const res = await helper.request('/api/library');
      expect(res.status).toBe(401);
      expect(res.json).toEqual({
        success: false,
        message: 'Authentication required.',
      });
    });

    it('returns owned games and supports keyword search filtering', async () => {
      const token = await helper.loginAsUser();

      const allOwned = await helper.request('/api/library', { token });
      expect(allOwned.status).toBe(200);
      expect(allOwned.json).toEqual({
        success: true,
        data: {
          totalOwned: 1,
          games: [
            {
              gameId: 'gm_01',
              code: 'D2',
              title: 'Dota 2',
              publisherName: 'Valve',
              publisherCountry: 'USA',
              category: 'Action',
              thumbnailUrl: '/assets/images/games/gm_01/slide-1.jpg',
              status: 'Ready',
              purchasedAt: '2026-11-15',
            },
          ],
        },
      });

      const noMatch = await helper.request('/api/library?search=NonExistentTitle', { token });
      expect(noMatch.status).toBe(200);
      expect(noMatch.json.data).toEqual({ totalOwned: 0, games: [] });
    });
  });

  describe('GET /api/library/:gameId', () => {
    it('returns owned game details including userReview and systemRequirements', async () => {
      const token = await helper.loginAsUser();
      const res = await helper.request('/api/library/gm_01', { token });
      expect(res.status).toBe(200);
      expect(res.json).toEqual({
        success: true,
        data: {
          gameId: 'gm_01',
          title: 'Dota 2',
          publisherName: 'Valve',
          category: 'Action',
          thumbnailUrl: '/assets/images/games/gm_01/slide-1.jpg',
          purchasedAt: '2026-11-15',
          description:
            'MOBA Game - Every day, millions of players worldwide enter battle as one of over a hundred Dota heroes in a 5v5 team clash.',
          userReview: {
            reviewId: 'rev_01',
            rating: 5,
            comment: 'Game sangat seru!',
          },
          systemRequirements: {
            os: 'Win 10',
            processor: 'Intel i3',
            ram: '8 GB RAM',
            gpu: 'NVIDIA GTX 660',
            storage: '60 GB available space',
          },
        },
      });
    });

    it('returns 404 Not Found when game is not in user library', async () => {
      const token = await helper.loginAsUser();
      const res = await helper.request('/api/library/gm_03', { token });
      expect(res.status).toBe(404);
      expect(res.json).toEqual({
        success: false,
        message: 'Game not found in your library.',
      });
    });
  });
});
