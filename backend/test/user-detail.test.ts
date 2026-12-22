import { TestServerHelper } from './helpers/test-server.helper.js';

describe('Module 8: Account Details / User Profile (/api/users/me)', () => {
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

  describe('GET /api/users/me', () => {
    it('returns 401 Unauthorized without Bearer token', async () => {
      const res = await helper.request('/api/users/me');
      expect(res.status).toBe(401);
      expect(res.json).toEqual({
        success: false,
        message: 'Authentication required.',
      });
    });

    it('returns full account details with server-computed age and memberSince', async () => {
      const token = await helper.loginAsUser();
      const res = await helper.request('/api/users/me', { token });
      expect(res.status).toBe(200);
      expect(res.json.success).toBe(true);
      expect(res.json.data).toMatchObject({
        userId: 'usr_01',
        username: 'johndoe',
        firstName: 'John',
        lastName: 'Doe',
        surname: 'Doe',
        email: 'johndoe@sunib.ac.id',
        phone: '+62 812-3456-7890',
        country: 'Indonesia',
        gender: 'M',
        dateOfBirth: '2002-05-14',
        isVerified: false,
        memberSince: '2026-10-01',
      });
      expect(typeof (res.json.data as { computedAge: number }).computedAge).toBe('number');
    });
  });

  describe('PUT /api/users/me', () => {
    it('updates editable profile fields while keeping email read-only', async () => {
      const token = await helper.loginAsUser();
      const updated = await helper.request('/api/users/me', {
        method: 'PUT',
        token,
        body: {
          username: 'johndoe_pro',
          firstName: 'Jonathan',
          lastName: 'Doe',
          surname: 'Doe',
          email: 'hacker@evil.com',
          phone: '+62 812-9999-8888',
          country: 'Indonesia',
          gender: 'M',
          dateOfBirth: '2000-05-14',
        },
      });
      expect(updated.status).toBe(200);
      expect(updated.json.success).toBe(true);
      expect(updated.json.message).toBe('Profile updated successfully.');
      expect(updated.json.data).toMatchObject({ username: 'johndoe_pro' });

      const profileAfter = await helper.request('/api/users/me', { token });
      expect((profileAfter.json.data as { email: string }).email).toBe('johndoe@sunib.ac.id');
      expect((profileAfter.json.data as { firstName: string }).firstName).toBe('Jonathan');
    });

    it('returns 409 Conflict when new username is already taken by another user', async () => {
      const token = await helper.loginAsUser();
      const res = await helper.request('/api/users/me', {
        method: 'PUT',
        token,
        body: {
          username: 'janesmith',
          firstName: 'John',
          lastName: 'Doe',
          surname: 'Doe',
          phone: '+62 812-3456-7890',
          country: 'Indonesia',
          gender: 'M',
          dateOfBirth: '2002-05-14',
        },
      });
      expect(res.status).toBe(409);
      expect(res.json).toEqual({
        success: false,
        message: 'Username is already taken or input data is invalid.',
      });
    });

    it('returns 400 Bad Request for invalid dateOfBirth format', async () => {
      const token = await helper.loginAsUser();
      const res = await helper.request('/api/users/me', {
        method: 'PUT',
        token,
        body: {
          username: 'johndoe',
          firstName: 'John',
          lastName: 'Doe',
          surname: 'Doe',
          phone: '+62 812-3456-7890',
          country: 'Indonesia',
          gender: 'M',
          dateOfBirth: '14-05-2002',
        },
      });
      expect(res.status).toBe(400);
      expect(res.json).toEqual({
        success: false,
        message: 'Username is already taken or input data is invalid.',
      });
    });
  });
});
