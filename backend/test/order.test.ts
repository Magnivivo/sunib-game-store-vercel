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
    it('returns pricing breakdown with active promo discount + 11% tax and platformFee = 0', async () => {
      const token = await helper.loginAsUser();
      // Active promo on gm_03: 10% off 500,000 => 450,000 + 11% tax (49,500) = 499,500
      const promo = helper.db.promoBanners.find((p) => p.game_id === 'gm_03');
      if (promo) promo.discount_percent = 10;

      const res = await helper.request('/api/orders/checkout/gm_03', { token });
      expect(res.status).toBe(200);
      expect(res.json).toEqual({
        success: true,
        data: {
          gameId: 'gm_03',
          title: 'Assassins Creed',
          publisherName: 'Ubisoft',
          publisherCountry: 'France',
          thumbnailUrl: '/assets/images/games/gm_03/slide-1.jpg',
          licensePrice: 500000,
          discountPercent: 10,
          discountAmount: 50000,
          taxRate: 0.11,
          taxAmount: 49500,
          platformFee: 0,
          totalAmount: 499500,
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
    it('returns 400 Bad Request for unsupported payment method or raw card number/cvv', async () => {
      const token = await helper.loginAsUser();

      const badMethod = await helper.request('/api/orders/checkout', {
        method: 'POST',
        token,
        body: { gameId: 'gm_03', paymentMethod: 'crypto' },
      });
      expect(badMethod.status).toBe(400);
      expect(badMethod.json).toEqual({
        success: false,
        message: 'Invalid payment method or game already owned.',
      });

      // PCI-DSS: reject raw cardNumber / cvv fields
      const rawCardRejected = await helper.request('/api/orders/checkout', {
        method: 'POST',
        token,
        body: {
          gameId: 'gm_03',
          paymentMethod: 'credit_card',
          paymentDetails: {
            cardholderName: 'John Doe',
            cardNumberLast4: '4242',
            cvv: '123',
          },
        },
      });
      expect(rawCardRejected.status).toBe(400);
    });

    it('executes checkout transaction with credit_card (FE standard), 11% tax, library delivery, and wishlist cleanup', async () => {
      const token = await helper.loginAsUser();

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
          paymentMethod: 'credit_card',
          paymentDetails: {
            cardholderName: 'John Doe',
            cardBrand: 'Visa',
            cardNumberLast4: '4242',
            expiryMonth: 12,
            expiryYear: 2029,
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
        licensePrice: 500000,
        discountPercent: 0,
        taxAmount: 55000,
        amountPaid: 555000,
        paymentMethod: 'credit_card',
        paymentStatus: 'PAID',
      });

      const wishlistAfter = await helper.request('/api/wishlist', { token });
      expect((wishlistAfter.json.data as { totalItems: number }).totalItems).toBe(0);

      const repurchase = await helper.request('/api/orders/checkout', {
        method: 'POST',
        token,
        body: {
          gameId: 'gm_03',
          paymentMethod: 'e_wallet',
          paymentDetails: { provider: 'GoPay' },
        },
      });
      expect(repurchase.status).toBe(409);
    });
  });

  describe('GET /api/orders/history', () => {
    it('returns 401 Unauthorized without Bearer token', async () => {
      const res = await helper.request('/api/orders/history');
      expect(res.status).toBe(401);
    });

    it('returns authenticated user order & payment history sorted ascending by day and hour', async () => {
      const token = await helper.loginAsUser();

      // Add an earlier order on the same day at an earlier hour and a later order to assert ASC ordering
      helper.db.orders.push(
        {
          order_id: 'ord_099',
          user_id: 'usr_01',
          game_id: 'gm_03',
          total_amount: 555000,
          order_status: 'Completed',
          ordered_at: '2026-11-15 08:15',
        },
        {
          order_id: 'ord_101',
          user_id: 'usr_01',
          game_id: 'gm_03',
          total_amount: 499500,
          order_status: 'Completed',
          ordered_at: '2026-11-16 14:45',
        },
      );

      const res = await helper.request('/api/orders/history', { token });
      expect(res.status).toBe(200);
      expect(res.json.success).toBe(true);
      const history = res.json.data as Array<{
        orderId: string;
        gameId: string;
        purchasedAt: string;
        thumbnailUrl: string;
      }>;
      expect(history.map((o) => `${o.orderId}@${o.purchasedAt}`)).toEqual([
        'ord_099@2026-11-15 08:15',
        'ord_100@2026-11-15 09:30',
        'ord_101@2026-11-16 14:45',
      ]);
      expect(history[1]?.thumbnailUrl).toBe('/assets/images/games/gm_01/slide-1.jpg');
    });
  });

  describe('GET /api/orders/games/:gameId', () => {
    it('returns detailed purchase receipt for a game bought by the authenticated user', async () => {
      const token = await helper.loginAsUser();
      const promo = helper.db.promoBanners.find((p) => p.game_id === 'gm_03');
      if (promo) promo.discount_percent = 20;

      const checkout = await helper.request('/api/orders/checkout', {
        method: 'POST',
        token,
        body: {
          gameId: 'gm_03',
          paymentMethod: 'e_wallet',
          paymentDetails: { provider: 'GoPay' },
        },
      });
      expect(checkout.status).toBe(201);
      // 500,000 - 20% (100,000) = 400,000 + 11% tax (44,000) = 444,000
      expect(checkout.json.data).toMatchObject({
        licensePrice: 500000,
        discountPercent: 20,
        discountAmount: 100000,
        taxRate: 0.11,
        taxAmount: 44000,
        amountPaid: 444000,
      });

      const detail = await helper.request('/api/orders/games/gm_03', { token });
      expect(detail.status).toBe(200);
      expect(detail.json.success).toBe(true);
      expect(detail.json.data).toMatchObject({
        gameId: 'gm_03',
        gameTitle: 'Assassins Creed',
        publisherName: 'Ubisoft',
        thumbnailUrl: '/assets/images/games/gm_03/slide-1.jpg',
        licensePrice: 500000,
        discountPercent: 20,
        discountAmount: 100000,
        taxRate: 0.11,
        taxAmount: 44000,
        amountPaid: 444000,
        status: 'PAID',
        buyerUsername: 'johndoe',
        buyerEmail: 'johndoe@sunib.ac.id',
      });
    });

    it('returns 404 Not Found if user has not purchased the requested game', async () => {
      const token = await helper.loginAsUser();
      const res = await helper.request('/api/orders/games/gm_03', { token });
      expect(res.status).toBe(404);
    });
  });
});
