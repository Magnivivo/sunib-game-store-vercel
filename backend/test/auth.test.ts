import { RateLimiterMiddleware } from '../src/middlewares/rate-limiter.middleware.js';
import { TestServerHelper } from './helpers/test-server.helper.js';

describe('Module 1: Authentication & Security (/api/auth)', () => {
  const helper = new TestServerHelper();

  beforeAll(async () => {
    await helper.start();
  });

  afterAll(async () => {
    await helper.stop();
  });

  beforeEach(() => {
    helper.db.seed();
    RateLimiterMiddleware.clearEmailVerificationBuckets();
  });

  describe('POST /api/auth/register', () => {
    const validPayload = {
      username: 'newplayer',
      firstName: 'New',
      lastName: 'Player',
      surname: 'One',
      email: 'newplayer@sunib.ac.id',
      phone: '+62 812-0000-1111',
      country: 'Indonesia',
      gender: 'M',
      dateOfBirth: '2003-03-10',
      password: 'Password123!',
      confirmPassword: 'Password123!',
    };

    it('returns 400 Bad Request when password does not meet complexity requirements', async () => {
      const res = await helper.request('/api/auth/register', {
        method: 'POST',
        body: { ...validPayload, password: 'password123', confirmPassword: 'password123' },
      });
      expect(res.status).toBe(400);
      expect(res.json.success).toBe(false);
      expect(res.json.message).toBe('Validation failed');
      expect(Array.isArray(res.json.errors)).toBe(true);
    });

    it('returns 400 Bad Request when passwords do not match', async () => {
      const res = await helper.request('/api/auth/register', {
        method: 'POST',
        body: { ...validPayload, confirmPassword: 'WrongPassword1!' },
      });
      expect(res.status).toBe(400);
      expect(res.json).toMatchObject({
        success: false,
        message: 'Validation failed',
        errors: ['Passwords do not match'],
      });
    });

    it('returns 201 Created with accessToken and dispatches a 6-digit OTP with 180s cooldown', async () => {
      const res = await helper.request('/api/auth/register', {
        method: 'POST',
        body: validPayload,
      });
      expect(res.status).toBe(201);
      expect(res.json.success).toBe(true);
      expect(res.json.message).toContain(validPayload.email);
      const data = res.json.data as Record<string, unknown>;
      expect(typeof data.accessToken).toBe('string');
      expect(data).toMatchObject({
        username: 'newplayer',
        email: 'newplayer@sunib.ac.id',
        role: 'USER',
        isVerified: false,
        cooldownSeconds: 180,
        expiresInSeconds: 180,
      });
    });

    it('returns 409 Conflict when username or email already exists', async () => {
      const res = await helper.request('/api/auth/register', {
        method: 'POST',
        body: { ...validPayload, username: 'johndoe' },
      });
      expect(res.status).toBe(409);
      expect(res.json).toEqual({
        success: false,
        message: 'Email or username is already registered.',
      });
    });
  });

  describe('POST /api/auth/login', () => {
    it('returns 200 OK with JWT accessToken, enforces per-session 2FA (isVerified: false), and sends OTP', async () => {
      const res = await helper.request('/api/auth/login', {
        method: 'POST',
        body: { identifier: 'johndoe', password: 'password123' },
      });
      expect(res.status).toBe(200);
      expect(res.json.success).toBe(true);
      expect(res.json.message).toBe('Login successful');
      const data = res.json.data as {
        accessToken: string;
        requiresVerification: boolean;
        cooldownSeconds: number;
        expiresInSeconds: number;
        user: { userId: string; username: string; role: string; isVerified: boolean };
      };
      expect(typeof data.accessToken).toBe('string');
      expect(data.requiresVerification).toBe(true);
      expect(data.cooldownSeconds).toBe(180);
      expect(data.expiresInSeconds).toBe(180);
      expect(data.user).toMatchObject({
        userId: 'usr_01',
        username: 'johndoe',
        role: 'USER',
        isVerified: false,
      });
      const otpRecord = helper.db.verifications.find((v) => v.email === 'johndoe@sunib.ac.id');
      expect(otpRecord).toBeDefined();
    });

    it('returns 200 OK with JWT accessToken using email', async () => {
      const res = await helper.request('/api/auth/login', {
        method: 'POST',
        body: { identifier: 'admin@sunib.ac.id', password: 'admin123' },
      });
      expect(res.status).toBe(200);
      expect((res.json.data as { user: { role: string } }).user.role).toBe('ADMIN');
    });

    it('returns 401 Unauthorized for invalid credentials', async () => {
      const res = await helper.request('/api/auth/login', {
        method: 'POST',
        body: { identifier: 'johndoe', password: 'wrongpassword' },
      });
      expect(res.status).toBe(401);
      expect(res.json).toEqual({
        success: false,
        message: 'Invalid username/email or password.',
      });
    });
  });

  describe('Email OTP Verification & 180-Second Rate Limiting', () => {
    it('returns 401 Unauthorized for /verify-email without Bearer token', async () => {
      const res = await helper.request('/api/auth/verify-email', {
        method: 'POST',
        body: { email: 'johndoe@sunib.ac.id', code: '123456' },
      });
      expect(res.status).toBe(401);
      expect(res.json.success).toBe(false);
    });

    it('verifies a newly registered account directly using register accessToken and rejects invalid codes', async () => {
      const reg = await helper.request('/api/auth/register', {
        method: 'POST',
        body: {
          username: 'otpuser',
          firstName: 'Otp',
          lastName: 'User',
          surname: 'Test',
          email: 'otpuser@sunib.ac.id',
          phone: '+62 812-1111-2222',
          country: 'Indonesia',
          gender: 'F',
          dateOfBirth: '2002-01-10',
          password: 'Password123!',
          confirmPassword: 'Password123!',
        },
      });
      const token = (reg.json.data as { accessToken: string }).accessToken;
      expect(typeof token).toBe('string');

      const badOtp = await helper.request('/api/auth/verify-email', {
        method: 'POST',
        token,
        body: { email: 'otpuser@sunib.ac.id', code: '000000' },
      });
      expect(badOtp.status).toBe(400);
      expect(badOtp.json).toEqual({
        success: false,
        message: 'Verification code is invalid or has expired.',
      });

      const otpRecord = helper.db.verifications.find((v) => v.email === 'otpuser@sunib.ac.id');
      expect(otpRecord).toBeDefined();

      const validOtp = await helper.request('/api/auth/verify-email', {
        method: 'POST',
        token,
        body: { email: 'otpuser@sunib.ac.id', code: otpRecord!.code },
      });
      expect(validOtp.status).toBe(200);
      expect(validOtp.json).toEqual({
        success: true,
        message: 'Email verified successfully.',
        data: { isVerified: true },
      });

      const meAfterVerify = await helper.request('/api/users/me', { token });
      expect(meAfterVerify.status).toBe(200);
      expect(meAfterVerify.json.data).toMatchObject({
        username: 'otpuser',
        email: 'otpuser@sunib.ac.id',
        isVerified: true,
      });
    });

    it('POST /api/auth/resend-verification succeeds once after cooldown elapses then enforces 180s 429 rate limit', async () => {
      const token = await helper.loginAsUser();
      // Simulate 180s having elapsed since the login 2FA OTP was sent
      RateLimiterMiddleware.clearEmailVerificationBuckets();
      for (const v of helper.db.verifications) {
        v.last_sent_at = new Date(Date.now() - 185 * 1000);
      }

      const first = await helper.request('/api/auth/resend-verification', {
        method: 'POST',
        token,
        body: { email: 'johndoe@sunib.ac.id' },
      });
      expect(first.status).toBe(200);
      expect(first.json).toEqual({
        success: true,
        message: 'A new verification code has been sent via Nodemailer.',
        data: {
          rateLimitSeconds: 180,
          cooldownSeconds: 180,
          expiresInSeconds: 180,
        },
      });

      const second = await helper.request('/api/auth/resend-verification', {
        method: 'POST',
        token,
        body: { email: 'johndoe@sunib.ac.id' },
      });
      expect(second.status).toBe(429);
      expect(second.json.success).toBe(false);
      expect(typeof second.json.retryAfterSeconds).toBe('number');
    });

    it('POST /api/auth/send-verification-email succeeds once after cooldown elapses then enforces 180s 429 rate limit', async () => {
      const token = await helper.loginAsSecondUser();
      RateLimiterMiddleware.clearEmailVerificationBuckets();
      for (const v of helper.db.verifications) {
        v.last_sent_at = new Date(Date.now() - 185 * 1000);
      }

      const first = await helper.request('/api/auth/send-verification-email', {
        method: 'POST',
        token,
        body: { email: 'janesmith@sunib.ac.id' },
      });
      expect(first.status).toBe(200);
      expect(first.json).toEqual({
        success: true,
        message: 'Verification email dispatched via Nodemailer.',
        data: {
          email: 'janesmith@sunib.ac.id',
          provider: 'nodemailer',
          rateLimitSeconds: 180,
          expiresInSeconds: 180,
        },
      });

      const second = await helper.request('/api/auth/send-verification-email', {
        method: 'POST',
        token,
        body: { email: 'janesmith@sunib.ac.id' },
      });
      expect(second.status).toBe(429);
      expect(second.json.success).toBe(false);
      expect(typeof second.json.retryAfterSeconds).toBe('number');
    });
  });

  describe('POST /api/auth/logout & Per-Session 2FA Deletion', () => {
    it('blocks protected endpoints with 403 before 2FA, unlocks after verify-email, deletes session on logout, and forces fresh 2FA on re-login', async () => {
      const token = await helper.loginUnverified('johndoe', 'password123');

      // Before 2FA: protected routes must return 403 Forbidden
      const blockedOrders = await helper.request('/api/orders/history', { token });
      expect(blockedOrders.status).toBe(403);
      expect(blockedOrders.json).toEqual({
        success: false,
        message: 'Email verification required for this session.',
      });

      const blockedLibrary = await helper.request('/api/library', { token });
      expect(blockedLibrary.status).toBe(403);

      // GET /api/users/me remains accessible pre-2FA so FE can hydrate /verify
      const preVerifyMe = await helper.request('/api/users/me', { token });
      expect(preVerifyMe.status).toBe(200);
      expect((preVerifyMe.json.data as { isVerified: boolean }).isVerified).toBe(false);

      // Verify the login 2FA OTP
      const loginOtp = helper.db.verifications.find(
        (v) => v.email === 'johndoe@sunib.ac.id' && !v.is_used,
      );
      expect(loginOtp).toBeDefined();
      const verifiedRes = await helper.request('/api/auth/verify-email', {
        method: 'POST',
        token,
        body: { email: 'johndoe@sunib.ac.id', code: loginOtp!.code },
      });
      expect(verifiedRes.status).toBe(200);

      // After 2FA: protected endpoints unlock immediately
      const unlockedOrders = await helper.request('/api/orders/history', { token });
      expect(unlockedOrders.status).toBe(200);

      const beforeLogout = await helper.request('/api/users/me', {
        method: 'GET',
        token,
      });
      expect(beforeLogout.status).toBe(200);
      expect((beforeLogout.json.data as { isVerified: boolean }).isVerified).toBe(true);

      const logoutRes = await helper.request('/api/auth/logout', {
        method: 'POST',
        token,
      });
      expect(logoutRes.status).toBe(200);
      expect(logoutRes.json).toEqual({
        success: true,
        message: 'Logged out successfully.',
        data: { loggedOut: true },
      });

      // Deleted session token must immediately fail with 401
      const afterLogout = await helper.request('/api/users/me', {
        method: 'GET',
        token,
      });
      expect(afterLogout.status).toBe(401);
      expect(afterLogout.json.success).toBe(false);

      // Cookie-only replay must also fail with 401
      const cookieOnlyAttempt = await helper.request('/api/users/me', {
        method: 'GET',
        headers: {
          Cookie: `token=${token}; accessToken=${token}`,
        },
      });
      expect(cookieOnlyAttempt.status).toBe(401);

      // Re-logging in requires fresh 2FA verification (isVerified: false)
      const relogin = await helper.request('/api/auth/login', {
        method: 'POST',
        body: { identifier: 'johndoe', password: 'password123' },
      });
      expect(relogin.status).toBe(200);
      expect((relogin.json.data as { user: { isVerified: boolean } }).user.isVerified).toBe(false);
    });
  });
});
