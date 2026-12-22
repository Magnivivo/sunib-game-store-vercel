import { TestServerHelper } from './helpers/test-server.helper.js';

describe('Module 5: My Wishlist (/api/wishlist)', () => {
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

  it('GET /api/wishlist returns 401 Unauthorized without Bearer token', async () => {
    const res = await helper.request('/api/wishlist');
    expect(res.status).toBe(401);
    expect(res.json).toEqual({
      success: false,
      message: 'Authentication required.',
    });
  });

  it('POST /api/wishlist adds a game, GET computes subtotal, and DELETE removes it', async () => {
    const token = await helper.loginAsUser();

    const added = await helper.request('/api/wishlist', {
      method: 'POST',
      token,
      body: { gameId: 'gm_03' },
    });
    expect(added.status).toBe(201);
    expect(added.json.success).toBe(true);
    expect(added.json.message).toBe('Game added to wishlist.');
    expect(added.json.data).toMatchObject({ gameId: 'gm_03' });

    const list = await helper.request('/api/wishlist', { token });
    expect(list.status).toBe(200);
    expect(list.json.data).toMatchObject({
      totalItems: 1,
      subtotal: 500000,
    });
    expect((list.json.data as { items: Array<{ gameId: string }> }).items[0]).toMatchObject({
      gameId: 'gm_03',
      title: 'Assassins Creed',
      publisherName: 'Ubisoft',
      publisherCountry: 'France',
      price: 500000,
    });

    const removed = await helper.request('/api/wishlist/gm_03', {
      method: 'DELETE',
      token,
    });
    expect(removed.status).toBe(200);
    expect(removed.json).toEqual({
      success: true,
      message: 'Game removed from wishlist.',
    });

    const removeMissing = await helper.request('/api/wishlist/gm_03', {
      method: 'DELETE',
      token,
    });
    expect(removeMissing.status).toBe(404);
    expect(removeMissing.json).toEqual({
      success: false,
      message: 'Game not found in wishlist.',
    });
  });

  it('POST /api/wishlist returns 409 Conflict if game is already in wishlist or library', async () => {
    const token = await helper.loginAsUser();

    // gm_01 is already owned in usr_01's library
    const ownedConflict = await helper.request('/api/wishlist', {
      method: 'POST',
      token,
      body: { gameId: 'gm_01' },
    });
    expect(ownedConflict.status).toBe(409);
    expect(ownedConflict.json).toEqual({
      success: false,
      message: 'Game is already in your wishlist or library.',
    });

    // Adding gm_03 twice triggers 409 on the second attempt
    await helper.request('/api/wishlist', {
      method: 'POST',
      token,
      body: { gameId: 'gm_03' },
    });
    const dupConflict = await helper.request('/api/wishlist', {
      method: 'POST',
      token,
      body: { gameId: 'gm_03' },
    });
    expect(dupConflict.status).toBe(409);
    expect(dupConflict.json).toEqual({
      success: false,
      message: 'Game is already in your wishlist or library.',
    });
  });

  it('POST /api/wishlist returns 404 Not Found for a non-existent game', async () => {
    const token = await helper.loginAsUser();
    const res = await helper.request('/api/wishlist', {
      method: 'POST',
      token,
      body: { gameId: 'gm_999' },
    });
    expect(res.status).toBe(404);
  });
});
