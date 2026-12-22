import { TestServerHelper } from './helpers/test-server.helper.js';

describe('Module 2 & 3a: Storefront & Game Details (/api/games)', () => {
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

  describe('GET /api/games', () => {
    it('returns all games publicly without ownership flags', async () => {
      const res = await helper.request('/api/games?search=&category=All&price=All&sort=highest_rated');
      expect(res.status).toBe(200);
      expect(res.json.success).toBe(true);
      const games = res.json.data as Array<Record<string, unknown>>;
      expect(games).toHaveLength(2);
      expect(games[0]).toMatchObject({
        gameId: 'gm_01',
        title: 'Dota 2',
        tags: ['Action'],
        releaseDate: '2026-10-05',
        isFree: true,
        averageRating: 5,
      });
      expect(games[0]?.isInLibrary).toBeUndefined();
    });

    it('includes isInLibrary and isWishlisted flags when authenticated', async () => {
      const token = await helper.loginAsUser();
      const res = await helper.request('/api/games', { token });
      expect(res.status).toBe(200);
      const games = res.json.data as Array<{ gameId: string; isInLibrary: boolean; isWishlisted: boolean }>;
      const dota = games.find((g) => g.gameId === 'gm_01');
      const ac = games.find((g) => g.gameId === 'gm_03');
      expect(dota?.isInLibrary).toBe(true);
      expect(ac?.isInLibrary).toBe(false);
    });

    it('supports search, category, price, and sort filtering', async () => {
      const freeOnly = await helper.request('/api/games?price=free');
      expect(freeOnly.status).toBe(200);
      expect((freeOnly.json.data as Array<{ gameId: string }>).map((g) => g.gameId)).toEqual(['gm_01']);

      const paidOnly = await helper.request('/api/games?price=paid');
      expect(paidOnly.status).toBe(200);
      expect((paidOnly.json.data as Array<{ gameId: string }>).map((g) => g.gameId)).toEqual(['gm_03']);

      const byCategory = await helper.request('/api/games?category=RPG');
      expect(byCategory.status).toBe(200);
      expect((byCategory.json.data as Array<{ gameId: string }>).map((g) => g.gameId)).toEqual(['gm_03']);

      const bySearch = await helper.request('/api/games?search=Ubisoft');
      expect(bySearch.status).toBe(200);
      expect((bySearch.json.data as Array<{ gameId: string }>).map((g) => g.gameId)).toEqual(['gm_03']);

      const priceDesc = await helper.request('/api/games?sort=price_desc');
      expect(priceDesc.status).toBe(200);
      expect((priceDesc.json.data as Array<{ gameId: string }>).map((g) => g.gameId)).toEqual([
        'gm_03',
        'gm_01',
      ]);

      const titleAsc = await helper.request('/api/games?sort=title_asc');
      expect(titleAsc.status).toBe(200);
      expect((titleAsc.json.data as Array<{ title: string }>).map((g) => g.title)).toEqual([
        'Assassins Creed',
        'Dota 2',
      ]);
    });

    it('returns 400 Bad Request for invalid filter or sort parameters', async () => {
      const res = await helper.request('/api/games?sort=unknown_sort');
      expect(res.status).toBe(400);
      expect(res.json).toEqual({
        success: false,
        message: 'Invalid filter or sort parameter.',
      });
    });
  });

  describe('GET /api/games/featured', () => {
    it('returns the featured hero game', async () => {
      const res = await helper.request('/api/games/featured');
      expect(res.status).toBe(200);
      expect(res.json.success).toBe(true);
      expect(res.json.data).toMatchObject({
        gameId: 'gm_03',
        title: 'Assassins Creed',
        licenseType: 'PC DIGITAL LICENSE',
        price: 500000,
        publisher: {
          publisherId: 'pub_02',
          name: 'Ubisoft',
          country: 'France',
        },
      });
    });

    it('returns 404 Not Found when no featured game exists', async () => {
      helper.db.promoBanners.length = 0;
      helper.db.games.length = 0;
      const res = await helper.request('/api/games/featured');
      expect(res.status).toBe(404);
      expect(res.json).toEqual({
        success: false,
        message: 'No featured game available.',
      });
    });
  });

  describe('GET /api/games/:gameId', () => {
    it('returns full game metadata, publisher info, and PC system requirements', async () => {
      const token = await helper.loginAsUser();
      const res = await helper.request('/api/games/gm_03', { token });
      expect(res.status).toBe(200);
      expect(res.json.success).toBe(true);
      expect(res.json.data).toMatchObject({
        gameId: 'gm_03',
        title: 'Assassins Creed',
        tags: ['RPG', 'Singleplayer'],
        price: 500000,
        discountPercent: 0,
        averageRating: 4,
        reviewCount: 1,
        thumbnailUrl: '/assets/images/games/gm_03/slide-1.jpg',
        images: [
          {
            imageId: 'img_02',
            imagePath: '/assets/images/games/gm_03/slide-1.jpg',
            displayOrder: 1,
            isThumbnail: true,
          },
          {
            imageId: 'img_03',
            imagePath: '/assets/images/games/gm_03/slide-2.jpg',
            displayOrder: 2,
            isThumbnail: false,
          },
        ],
        isInLibrary: false,
        publisher: {
          publisherId: 'pub_02',
          code: 'UB',
          name: 'Ubisoft',
          country: 'France',
        },
        systemRequirements: {
          os: 'Win 10/11',
          processor: 'Intel i5',
          ram: '16 GB RAM',
          gpu: 'NVIDIA GTX 1060',
          storage: '100 GB available space',
        },
      });
    });

    it('returns 404 Not Found when game does not exist', async () => {
      const res = await helper.request('/api/games/gm_999');
      expect(res.status).toBe(404);
      expect(res.json).toEqual({
        success: false,
        message: 'Game not found.',
      });
    });
  });
});
