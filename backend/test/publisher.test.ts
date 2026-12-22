import { TestServerHelper } from './helpers/test-server.helper.js';

describe('Module 2c & 4: Publishers & Studio Profiles (/api/publishers)', () => {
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

  describe('GET /api/publishers', () => {
    it('returns SDG 8 spotlight studios with published titles count', async () => {
      const res = await helper.request('/api/publishers');
      expect(res.status).toBe(200);
      expect(res.json.success).toBe(true);
      expect(res.json.data).toEqual([
        {
          publisherId: 'pub_02',
          code: 'UB',
          name: 'Ubisoft',
          country: 'France',
          logoUrl: '/assets/images/publishers/logos/pub_02.png',
          bannerUrl: '/assets/images/publishers/banners/pub_02-banner.jpg',
          publishedTitlesCount: 1,
        },
        {
          publisherId: 'pub_01',
          code: 'VA',
          name: 'Valve',
          country: 'USA',
          logoUrl: '/assets/images/publishers/logos/pub_01.png',
          bannerUrl: '/assets/images/publishers/banners/pub_01-banner.jpg',
          publishedTitlesCount: 1,
        },
      ]);
    });
  });

  describe('GET /api/publishers/:publisherId', () => {
    it('returns studio profile metadata and published games (with isInLibrary when authenticated)', async () => {
      const token = await helper.loginAsUser();
      const res = await helper.request('/api/publishers/pub_01', { token });
      expect(res.status).toBe(200);
      expect(res.json.success).toBe(true);
      expect(res.json.data).toEqual({
        publisherId: 'pub_01',
        code: 'VA',
        name: 'Valve',
        country: 'USA',
        website: 'valve.com',
        contactEmail: 'contact@valve.com',
        logoUrl: '/assets/images/publishers/logos/pub_01.png',
        bannerUrl: '/assets/images/publishers/banners/pub_01-banner.jpg',
        isSdg8Partner: true,
        publishedTitlesCount: 1,
        games: [
          {
            gameId: 'gm_01',
            title: 'Dota 2',
            shortDescription:
              'MOBA Game - Every day, millions of players worldwide enter battle as one of over a hundred Dota heroes in a 5v5 team cla',
            category: 'Action',
            price: 0,
            discountPercent: 0,
            isFree: true,
            averageRating: 5,
            reviewCount: 1,
            thumbnailUrl: '/assets/images/games/gm_01/slide-1.jpg',
            isInLibrary: true,
          },
        ],
      });
    });

    it('returns 404 Not Found for an unknown publisherId', async () => {
      const res = await helper.request('/api/publishers/pub_999');
      expect(res.status).toBe(404);
      expect(res.json).toEqual({
        success: false,
        message: 'Publisher not found.',
      });
    });
  });
});
