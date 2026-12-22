import { TestServerHelper } from './helpers/test-server.helper.js';

describe('Module 9: Catalog Console / Admin CRUD (/api/admin)', () => {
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

  const newPublisherPayload = {
    code: 'CP',
    name: 'Capcom',
    country: 'Japan',
    website: 'capcom.com',
    contactEmail: 'contact@capcom.com',
    isSdg8Partner: true,
  };

  const newGamePayload = {
    title: 'Monster Hunter',
    publisherId: 'pub_01',
    category: 'RPG',
    tags: ['RPG', 'Co-op'],
    description: 'Hunt colossal monsters across vibrant ecosystems.',
    price: 600000,
    systemRequirements: {
      os: 'Win 10/11',
      processor: 'Intel i5',
      ram: '16 GB RAM',
      gpu: 'NVIDIA GTX 1060',
      storage: '80 GB available space',
    },
  };

  describe('Role Authorization Guard', () => {
    it('returns 401 Unauthorized when no token is provided', async () => {
      const res = await helper.request('/api/admin/games', {
        method: 'POST',
        body: newGamePayload,
      });
      expect(res.status).toBe(401);
    });

    it('returns 403 Forbidden for non-ADMIN users across all admin routes', async () => {
      const userToken = await helper.loginAsUser();

      const createGame = await helper.request('/api/admin/games', {
        method: 'POST',
        token: userToken,
        body: newGamePayload,
      });
      expect(createGame.status).toBe(403);
      expect(createGame.json).toEqual({
        success: false,
        message: 'Admin access required.',
      });

      const updateGame = await helper.request('/api/admin/games/gm_01', {
        method: 'PUT',
        token: userToken,
        body: { price: 100000 },
      });
      expect(updateGame.status).toBe(403);

      const deleteGame = await helper.request('/api/admin/games/gm_01', {
        method: 'DELETE',
        token: userToken,
      });
      expect(deleteGame.status).toBe(403);

      const createPublisher = await helper.request('/api/admin/publishers', {
        method: 'POST',
        token: userToken,
        body: newPublisherPayload,
      });
      expect(createPublisher.status).toBe(403);
    });
  });

  describe('POST /api/admin/publishers', () => {
    it('creates a new studio partner and rejects duplicates with 409 Conflict', async () => {
      const adminToken = await helper.loginAsAdmin();

      const created = await helper.request('/api/admin/publishers', {
        method: 'POST',
        token: adminToken,
        body: newPublisherPayload,
      });
      expect(created.status).toBe(201);
      expect(created.json.success).toBe(true);
      expect(created.json.message).toBe('Publisher created successfully.');
      expect(created.json.data).toMatchObject({ name: 'Capcom' });

      const duplicate = await helper.request('/api/admin/publishers', {
        method: 'POST',
        token: adminToken,
        body: newPublisherPayload,
      });
      expect(duplicate.status).toBe(409);
      expect(duplicate.json).toEqual({
        success: false,
        message: 'Publisher already exists or admin access required.',
      });
    });
  });

  describe('POST, PUT, DELETE /api/admin/games', () => {
    it('creates, updates, and deletes a game listing as ADMIN', async () => {
      const adminToken = await helper.loginAsAdmin();

      const created = await helper.request('/api/admin/games', {
        method: 'POST',
        token: adminToken,
        body: newGamePayload,
      });
      expect(created.status).toBe(201);
      expect(created.json.success).toBe(true);
      expect(created.json.message).toBe('Game created successfully.');
      const gameId = (created.json.data as { gameId: string }).gameId;
      expect(gameId).toMatch(/^gm_/);

      const updated = await helper.request(`/api/admin/games/${gameId}`, {
        method: 'PUT',
        token: adminToken,
        body: { title: 'Monster Hunter', price: 550000, category: 'RPG' },
      });
      expect(updated.status).toBe(200);
      expect(updated.json).toEqual({
        success: true,
        message: 'Game updated successfully.',
      });

      const deleted = await helper.request(`/api/admin/games/${gameId}`, {
        method: 'DELETE',
        token: adminToken,
      });
      expect(deleted.status).toBe(200);
      expect(deleted.json).toEqual({
        success: true,
        message: 'Game deleted successfully.',
      });
    });

    it('returns 400 for non-existent publisher and 404 when updating/deleting missing game', async () => {
      const adminToken = await helper.loginAsAdmin();

      const badPub = await helper.request('/api/admin/games', {
        method: 'POST',
        token: adminToken,
        body: { ...newGamePayload, publisherId: 'pub_missing' },
      });
      expect(badPub.status).toBe(400);

      const updateMissing = await helper.request('/api/admin/games/gm_missing', {
        method: 'PUT',
        token: adminToken,
        body: { price: 100000 },
      });
      expect(updateMissing.status).toBe(404);

      const deleteMissing = await helper.request('/api/admin/games/gm_missing', {
        method: 'DELETE',
        token: adminToken,
      });
      expect(deleteMissing.status).toBe(404);
    });
  });
});
