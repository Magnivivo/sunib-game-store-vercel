import { DatabaseConfig } from '../config/database.js';
import type { Gender } from '../types/auth.type.js';
import type { UserProfileDbRow } from '../types/user-detail.type.js';

export interface UpdateUserProfileDbInput {
  username: string;
  fullName: string;
  phone: string;
  country: string;
  gender: Gender;
  dateOfBirth: string;
}

export class UserDetailRepository {
  private readonly db: DatabaseConfig;

  public constructor(db: DatabaseConfig = DatabaseConfig.getInstance()) {
    this.db = db;
  }

  public async findProfileById(userId: string): Promise<UserProfileDbRow | null> {
    const sql = `
      SELECT
        user_id,
        username,
        user_fullname,
        user_email AS email,
        COALESCE(user_phone, '') AS phone,
        COALESCE(user_country, 'Indonesia') AS country,
        COALESCE(TRIM(user_gender), 'M') AS gender,
        TO_CHAR(user_dob, 'YYYY-MM-DD') AS date_of_birth,
        EXTRACT(YEAR FROM AGE(CURRENT_DATE, user_dob))::int AS computed_age,
        COALESCE(user_avatar_path, '/assets/images/defaults/default-avatar.png') AS avatar_url,
        is_verified,
        TO_CHAR(user_created_at, 'YYYY-MM-DD') AS member_since
      FROM user_table
      WHERE user_id = $1
      LIMIT 1
    `;
    const result = await this.db.query<UserProfileDbRow>(sql, [userId]);
    return result.rows[0] ?? null;
  }

  public async isUsernameTakenByAnotherUser(
    username: string,
    excludeUserId: string,
  ): Promise<boolean> {
    const sql = `
      SELECT 1
      FROM user_table
      WHERE LOWER(username) = LOWER($1) AND user_id <> $2
      LIMIT 1
    `;
    const result = await this.db.query(sql, [username, excludeUserId]);
    return result.rowCount !== null && result.rowCount > 0;
  }

  public async updateProfile(
    userId: string,
    input: UpdateUserProfileDbInput,
  ): Promise<{ username: string; computed_age: number } | null> {
    const sql = `
      UPDATE user_table
      SET
        username = $2,
        user_fullname = $3,
        user_phone = $4,
        user_country = $5,
        user_gender = $6,
        user_dob = $7
      WHERE user_id = $1
      RETURNING
        username,
        EXTRACT(YEAR FROM AGE(CURRENT_DATE, user_dob))::int AS computed_age
    `;
    const result = await this.db.query<{ username: string; computed_age: number }>(sql, [
      userId,
      input.username,
      input.fullName,
      input.phone,
      input.country,
      input.gender,
      input.dateOfBirth,
    ]);
    return result.rows[0] ?? null;
  }
}
