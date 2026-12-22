import { TestServerHelper } from './helpers/test-server.helper.js';

describe('Module 6: Single-Game Checkout & Orders (/api/orders)', () => {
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

  describe('GET /api/orders/checkout/:gameId', () => {
    it('returns pricing breakdown with platformFee = 0', async () => {
      const token = await helper.loginAsUser();
      const res = await helper.request('/api/orders/checkout/gm_03', { token });
      expect(res.status).toBe(200);
      expect(res.json).toEqual({
        success: true,
        data: {
          gameId: 'gm_03',
          title: 'Assassins Creed',
          publisherName: 'Ubisoft',
          publisherCountry: 'France',
          licensePrice: 500000,
          platformFee: 0,
          totalAmount: 500000,
        },
      });
    });

    it('returns 409 Conflict if user already owns the game', async () => {
      const token = await helper.loginAsUser();
      const res = await helper.request('/api/orders/checkout/gm_01', { token });
      expect(res.status).toBe(409);
      expect(res.json).toEqual({
        success: false,
        message: 'You already own this digital license.',
      });
    });

    it('returns 404 Not Found when game does not exist', async () => {
      const token = await helper.loginAsUser();
      const res = await helper.request('/api/orders/checkout/gm_999', { token });
      expect(res.status).toBe(404);
    });
  });

  describe('POST /api/orders/checkout', () => {
    it('returns 400 Bad Request for an unsupported payment method', async () => {
      const token = await helper.loginAsUser();
      const res = await helper.request('/api/orders/checkout', {
        method: 'POST',
        token,
        body: { gameId: 'gm_03', paymentMethod: 'CRYPTO' },
      });
      expect(res.status).toBe(400);
      expect(res.json).toEqual({
        success: false,
        message: 'Invalid payment method or game already owned.',
      });
    });

    it('executes checkout transaction: creates order, adds to library, and removes from wishlist', async () => {
      const token = await helper.loginAsUser();

      // Pre-add gm_03 to wishlist to verify transactional cleanup
      await helper.request('/api/wishlist', {
        method: 'POST',
        token,
        body: { gameId: 'gm_03' },
      });

      const checkout = await helper.request('/api/orders/checkout', {
        method: 'POST',
        token,
        body: {
          gameId: 'gm_03',
          paymentMethod: 'CREDIT_CARD',
          paymentDetails: {
            cardholderName: 'John Doe',
            cardNumberLast4: '4242',
          },
        },
      });
      expect(checkout.status).toBe(201);
      expect(checkout.json.success).toBe(true);
      expect(checkout.json.message).toBe(
        'Payment successful. Assassins Creed has been added to your game library.',
      );
      expect(checkout.json.data).toMatchObject({
        gameId: 'gm_03',
        gameTitle: 'Assassins Creed',
        amountPaid: 500000,
        paymentMethod: 'CREDIT_CARD',
        paymentStatus: 'PAID',
      });

      // Wishlist entry removed
      const wishlistAfter = await helper.request('/api/wishlist', { token });
      expect((wishlistAfter.json.data as { totalItems: number }).totalItems).toBe(0);

      // Duplicate purchase attempt returns 409 Conflict
      const repurchase = await helper.request('/api/orders/checkout', {
        method: 'POST',
        token,
        body: { gameId: 'gm_03', paymentMethod: 'E_WALLET' },
      });
      expect(repurchase.status).toBe(409);
    });
  });

  describe('GET /api/orders/history', () => {
    it('returns 401 Unauthorized without Bearer token', async () => {
      const res = await helper.request('/api/orders/history');
      expect(res.status).toBe(401);
    });

    it('returns authenticated user order & payment history', async () => {
      const token = await helper.loginAsUser();
      const res = await helper.request('/api/orders/history', { token });
      expect(res.status).toBe(200);
      expect(res.json.success).toBe(true);
      expect(res.json.data).toEqual([
        {
          orderId: 'ord_100',
          gameTitle: 'Dota 2',
          publisherName: 'Valve',
          amountPaid: 0,
          paymentMethod: 'GoPay',
          status: 'PAID',
          purchasedAt: '2026-11-15',
        },
      ]);
    });
  });
});
