import { TestServerHelper } from './helpers/test-server.helper.js';

describe('Image Assets API (/api/images)', () => {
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

  it('GET /api/images/games returns grouped game thumbnails and galleries from game_image', async () => {
    const res = await helper.request('/api/images/games');
    expect(res.status).toBe(200);
    expect(res.json.success).toBe(true);
    expect(res.json.data).toEqual([
      {
        gameId: 'gm_01',
        thumbnailUrl: '/assets/images/games/gm_01/slide-1.jpg',
        images: [
          {
            imageId: 'img_01',
            imagePath: '/assets/images/games/gm_01/slide-1.jpg',
            displayOrder: 1,
            isThumbnail: true,
          },
        ],
      },
      {
        gameId: 'gm_03',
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
      },
    ]);
  });

  it('GET /api/images/games/:gameId returns images for a single game and 404 for unknown game', async () => {
    const ok = await helper.request('/api/images/games/gm_03');
    expect(ok.status).toBe(200);
    expect(ok.json.data).toMatchObject({
      gameId: 'gm_03',
      thumbnailUrl: '/assets/images/games/gm_03/slide-1.jpg',
    });
    expect((ok.json.data as { images: unknown[] }).images).toHaveLength(2);

    const missing = await helper.request('/api/images/games/gm_999');
    expect(missing.status).toBe(404);
  });

  it('GET /api/images/publishers/:publisherId returns publisher logo and banner URLs', async () => {
    const ok = await helper.request('/api/images/publishers/pub_01');
    expect(ok.status).toBe(200);
    expect(ok.json.data).toEqual({
      publisherId: 'pub_01',
      logoUrl: '/assets/images/publishers/logos/pub_01.png',
      bannerUrl: '/assets/images/publishers/banners/pub_01-banner.jpg',
    });

    const missing = await helper.request('/api/images/publishers/pub_999');
    expect(missing.status).toBe(404);
  });

  it('GET /api/images/promos returns active promo banner images', async () => {
    const res = await helper.request('/api/images/promos');
    expect(res.status).toBe(200);
    expect(res.json.success).toBe(true);
    expect(res.json.data).toEqual([
      {
        promoId: 'PRM001',
        gameId: 'gm_03',
        promoTitle: 'Featured Promo',
        promoImageUrl: '/assets/images/promos/banner-1.jpg',
        discountPercent: 0,
        displayOrder: 1,
      },
    ]);
  });
});
