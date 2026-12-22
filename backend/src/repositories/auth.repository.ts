import type { PoolClient } from 'pg';
import { DatabaseConfig } from '../config/database.js';
import type {
  EmailVerificationDbRow,
  Gender,
  UserAuthDbRow,
  UserRole,
} from '../types/auth.type.js';

export interface CreateUserRecordInput {
  userId: string;
  username: string;
  fullName: string;
  email: string;
  phone: string;
  country: string;
  gender: Gender;
  dateOfBirth: string;
  passwordHash: string;
  role?: UserRole;
}

export class AuthRepository {
  private readonly db: DatabaseConfig;

  public constructor(db: DatabaseConfig = DatabaseConfig.getInstance()) {
    this.db = db;
  }

  public async existsByUsernameOrEmail(username: string, email: string): Promise<boolean> {
    const query = `
      SELECT 1
      FROM user_table
      WHERE LOWER(username) = LOWER($1) OR LOWER(user_email) = LOWER($2)
      LIMIT 1
    `;
    const result = await this.db.query(query, [username, email]);
    return result.rowCount !== null && result.rowCount > 0;
  }

  public async findByIdentifier(identifier: string): Promise<UserAuthDbRow | null> {
    const query = `
      SELECT
        user_id,
        username,
        user_email AS email,
        user_password AS password_hash,
        user_role AS role,
        is_verified
      FROM user_table
      WHERE LOWER(username) = LOWER($1) OR LOWER(user_email) = LOWER($1)
      LIMIT 1
    `;
    const result = await this.db.query<UserAuthDbRow>(query, [identifier]);
    return result.rows[0] ?? null;
  }

  public async findById(userId: string): Promise<UserAuthDbRow | null> {
    const query = `
      SELECT
        user_id,
        username,
        user_email AS email,
        user_password AS password_hash,
        user_role AS role,
        is_verified
      FROM user_table
      WHERE user_id = $1
      LIMIT 1
    `;
    const result = await this.db.query<UserAuthDbRow>(query, [userId]);
    return result.rows[0] ?? null;
  }

  public async createUserWithVerification(
    input: CreateUserRecordInput,
    otpCode: string,
    expirySeconds: number,
  ): Promise<UserAuthDbRow> {
    const client: PoolClient = await this.db.getClient();
    try {
      await client.query('BEGIN');

      const insertUserQuery = `
        INSERT INTO user_table (
          user_id, username, user_fullname, user_email, user_phone,
          user_gender, user_dob, user_password, user_country,
          user_role, is_verified
        )
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, FALSE)
        RETURNING
          user_id,
          username,
          user_email AS email,
          user_password AS password_hash,
          user_role AS role,
          is_verified
      `;
      const userResult = await client.query<UserAuthDbRow>(insertUserQuery, [
        input.userId,
        input.username,
        input.fullName,
        input.email,
        input.phone,
        input.gender,
        input.dateOfBirth,
        input.passwordHash,
        input.country,
        input.role ?? 'USER',
      ]);

      const createdUser = userResult.rows[0];
      if (!createdUser) {
        throw new Error('Failed to insert user record.');
      }

      const insertVerificationQuery = `
        INSERT INTO email_verification (user_id, email, code, expires_at, last_sent_at)
        VALUES ($1, $2, $3, NOW() + ($4 * INTERVAL '1 second'), NOW())
      `;
      await client.query(insertVerificationQuery, [
        input.userId,
        input.email,
        otpCode,
        expirySeconds,
      ]);

      await client.query('COMMIT');
      return createdUser;
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  }

  public async findLatestVerificationByEmail(email: string): Promise<EmailVerificationDbRow | null> {
    const query = `
      SELECT verification_id, user_id, email, code, expires_at, last_sent_at, is_used
      FROM email_verification
      WHERE LOWER(email) = LOWER($1)
      ORDER BY last_sent_at DESC
      LIMIT 1
    `;
    const result = await this.db.query<EmailVerificationDbRow>(query, [email]);
    return result.rows[0] ?? null;
  }

  public async createVerificationCode(
    userId: string,
    email: string,
    otpCode: string,
    expirySeconds: number,
  ): Promise<void> {
    const client: PoolClient = await this.db.getClient();
    try {
      await client.query('BEGIN');

      await client.query(
        `
          UPDATE email_verification
          SET is_used = TRUE
          WHERE user_id = $1 AND LOWER(email) = LOWER($2) AND is_used = FALSE
        `,
        [userId, email],
      );

      await client.query(
        `
          INSERT INTO email_verification (user_id, email, code, expires_at, last_sent_at)
          VALUES ($1, $2, $3, NOW() + ($4 * INTERVAL '1 second'), NOW())
        `,
        [userId, email, otpCode, expirySeconds],
      );

      await client.query('COMMIT');
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  }

  public async verifyOtpAndMarkUserVerified(
    userId: string,
    email: string,
    code: string,
  ): Promise<boolean> {
    const client: PoolClient = await this.db.getClient();
    try {
      await client.query('BEGIN');

      const findQuery = `
        SELECT verification_id
        FROM email_verification
        WHERE user_id = $1
          AND LOWER(email) = LOWER($2)
          AND code = $3
          AND is_used = FALSE
          AND expires_at > NOW()
        ORDER BY created_at DESC
        LIMIT 1
        FOR UPDATE
      `;
      const found = await client.query<{ verification_id: number }>(findQuery, [
        userId,
        email,
        code,
      ]);

      const verification = found.rows[0];
      if (!verification) {
        await client.query('ROLLBACK');
        return false;
      }

      await client.query(
        `
          UPDATE email_verification
          SET is_used = TRUE
          WHERE verification_id = $1
        `,
        [verification.verification_id],
      );

      await client.query(
        `
          UPDATE user_table
          SET is_verified = TRUE
          WHERE user_id = $1
        `,
        [userId],
      );

      await client.query('COMMIT');
      return true;
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  }

  public async resetVerificationStatus(userId: string): Promise<void> {
    await this.db.query(
      `
        UPDATE user_table
        SET is_verified = FALSE
        WHERE user_id = $1
      `,
      [userId],
    );
  }

  public async createSession(
    sessionId: string,
    userId: string,
    expiresAt: Date,
    isVerified = false,
  ): Promise<void> {
    await this.db.query(
      `
        INSERT INTO user_session (session_id, user_id, is_verified, expires_at)
        VALUES ($1, $2, $3, $4)
      `,
      [sessionId, userId, isVerified, expiresAt.toISOString()],
    );
  }

  public async findActiveSession(
    sessionId: string,
  ): Promise<{ session_id: string; user_id: string; is_verified: boolean } | null> {
    const result = await this.db.query<{
      session_id: string;
      user_id: string;
      is_verified: boolean;
    }>(
      `
        SELECT session_id, user_id, is_verified
        FROM user_session
        WHERE session_id = $1
          AND expires_at > NOW()
        LIMIT 1
      `,
      [sessionId],
    );
    return result.rows[0] ?? null;
  }

  public async markSessionVerified(sessionId: string): Promise<void> {
    await this.db.query(
      `
        UPDATE user_session
        SET is_verified = TRUE
        WHERE session_id = $1
      `,
      [sessionId],
    );
  }

  public async deleteSession(sessionId: string): Promise<void> {
    await this.db.query(
      `
        DELETE FROM user_session
        WHERE session_id = $1
      `,
      [sessionId],
    );
  }
}
