import crypto from 'node:crypto';
import type { PoolClient } from 'pg';
import { DatabaseConfig } from '../config/database.js';
import type {
  CreatePublisherPayload,
  UpdateGamePayload,
} from '../types/admin.type.js';
import type { SystemRequirements } from '../types/game.type.js';
import { ConflictError } from '../utils/error-classes.util.js';

export interface CreateGameRecordInput {
  gameId: string;
  publisherId: string;
  title: string;
  description: string;
  category: string;
  tags: string[];
  price: number;
  systemRequirements: SystemRequirements;
}

export class AdminRepository {
  private readonly db: DatabaseConfig;

  public constructor(db: DatabaseConfig = DatabaseConfig.getInstance()) {
    this.db = db;
  }

  private async linkCategories(
    client: PoolClient,
    gameId: string,
    categoryNames: string[],
  ): Promise<void> {
    const uniqueNames = Array.from(
      new Set(categoryNames.map((name) => name.trim()).filter((name) => name.length > 0)),
    );

    for (const categoryName of uniqueNames) {
      const existing = await client.query<{ category_id: string }>(
        'SELECT category_id FROM category WHERE LOWER(category_name) = LOWER($1) LIMIT 1',
        [categoryName],
      );

      let categoryId = existing.rows[0]?.category_id;
      if (!categoryId) {
        categoryId = `cat_${crypto.randomBytes(6).toString('hex')}`;
        await client.query(
          'INSERT INTO category (category_id, category_name) VALUES ($1, $2)',
          [categoryId, categoryName],
        );
      }

      await client.query(
        'INSERT INTO game_category (game_id, category_id) VALUES ($1, $2) ON CONFLICT DO NOTHING',
        [gameId, categoryId],
      );
    }
  }

  public async publisherExists(publisherId: string): Promise<boolean> {
    const result = await this.db.query(
      'SELECT 1 FROM publisher WHERE publisher_id = $1 LIMIT 1',
      [publisherId],
    );
    return result.rowCount !== null && result.rowCount > 0;
  }

  public async publisherExistsByEmailOrName(email: string, name: string): Promise<boolean> {
    const result = await this.db.query(
      'SELECT 1 FROM publisher WHERE LOWER(publisher_email) = LOWER($1) OR LOWER(publisher_name) = LOWER($2) LIMIT 1',
      [email, name],
    );
    return result.rowCount !== null && result.rowCount > 0;
  }

  public async createGameWithRequirements(
    input: CreateGameRecordInput,
  ): Promise<{ game_id: string; title: string }> {
    const client: PoolClient = await this.db.getClient();
    try {
      await client.query('BEGIN');

      const gameResult = await client.query<{ game_id: string; title: string }>(
        `
          INSERT INTO game (
            game_id, publisher_id, game_title, game_desc, game_price, release_date
          )
          VALUES ($1, $2, $3, $4, $5, CURRENT_DATE)
          RETURNING game_id, game_title AS title
        `,
        [input.gameId, input.publisherId, input.title, input.description, input.price],
      );

      const createdGame = gameResult.rows[0];
      if (!createdGame) {
        throw new Error('Failed to create game.');
      }

      const requirementId = `req_${crypto.randomBytes(6).toString('hex')}`;
      await client.query(
        `
          INSERT INTO system_requirement (
            requirement_id, game_id, req_os, req_ram, req_gpu, req_processor, req_storage
          )
          VALUES ($1, $2, $3, $4, $5, $6, $7)
        `,
        [
          requirementId,
          input.gameId,
          input.systemRequirements.os,
          input.systemRequirements.ram,
          input.systemRequirements.gpu,
          input.systemRequirements.processor,
          input.systemRequirements.storage,
        ],
      );

      await this.linkCategories(client, input.gameId, [input.category, ...input.tags]);

      await client.query('COMMIT');
      return createdGame;
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  }

  public async updateGame(gameId: string, payload: UpdateGamePayload): Promise<boolean> {
    const client: PoolClient = await this.db.getClient();
    try {
      await client.query('BEGIN');

      const existing = await client.query('SELECT 1 FROM game WHERE game_id = $1 LIMIT 1', [
        gameId,
      ]);
      if (existing.rowCount === null || existing.rowCount === 0) {
        await client.query('ROLLBACK');
        return false;
      }

      const setClauses: string[] = [];
      const values: unknown[] = [];
      let paramIndex = 1;

      const pushField = (column: string, value: unknown): void => {
        setClauses.push(`${column} = $${paramIndex}`);
        values.push(value);
        paramIndex += 1;
      };

      if (payload.title !== undefined) pushField('game_title', payload.title);
      if (payload.publisherId !== undefined) pushField('publisher_id', payload.publisherId);
      if (payload.description !== undefined) pushField('game_desc', payload.description);
      if (payload.price !== undefined) pushField('game_price', payload.price);

      if (setClauses.length > 0) {
        values.push(gameId);
        await client.query(
          `UPDATE game SET ${setClauses.join(', ')} WHERE game_id = $${paramIndex}`,
          values,
        );
      }

      if (payload.category !== undefined || payload.tags !== undefined) {
        await client.query('DELETE FROM game_category WHERE game_id = $1', [gameId]);
        const nextCategories = [
          ...(payload.category !== undefined ? [payload.category] : []),
          ...(payload.tags ?? []),
        ];
        await this.linkCategories(client, gameId, nextCategories);
      }

      if (payload.systemRequirements) {
        const srClauses: string[] = [];
        const srValues: unknown[] = [];
        let srIndex = 1;

        const pushSr = (column: string, value: unknown): void => {
          srClauses.push(`${column} = $${srIndex}`);
          srValues.push(value);
          srIndex += 1;
        };

        if (payload.systemRequirements.os !== undefined) {
          pushSr('req_os', payload.systemRequirements.os);
        }
        if (payload.systemRequirements.processor !== undefined) {
          pushSr('req_processor', payload.systemRequirements.processor);
        }
        if (payload.systemRequirements.ram !== undefined) {
          pushSr('req_ram', payload.systemRequirements.ram);
        }
        if (payload.systemRequirements.gpu !== undefined) {
          pushSr('req_gpu', payload.systemRequirements.gpu);
        }
        if (payload.systemRequirements.storage !== undefined) {
          pushSr('req_storage', payload.systemRequirements.storage);
        }

        if (srClauses.length > 0) {
          srValues.push(gameId);
          await client.query(
            `UPDATE system_requirement SET ${srClauses.join(', ')} WHERE game_id = $${srIndex}`,
            srValues,
          );
        }
      }

      await client.query('COMMIT');
      return true;
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  }

  public async deleteGame(gameId: string): Promise<boolean> {
    try {
      const result = await this.db.query('DELETE FROM game WHERE game_id = $1', [gameId]);
      return result.rowCount !== null && result.rowCount > 0;
    } catch (error) {
      const pgErr = error as { code?: string } | null;
      if (pgErr && pgErr.code === '23503') {
        throw new ConflictError(
          'Cannot delete game because it has existing orders or library ownership records.',
        );
      }
      throw error;
    }
  }

  public async createPublisher(
    publisherId: string,
    payload: CreatePublisherPayload,
  ): Promise<{ publisher_id: string; name: string }> {
    const sql = `
      INSERT INTO publisher (
        publisher_id, publisher_name, publisher_email, publisher_website, publisher_province
      )
      VALUES ($1, $2, $3, $4, $5)
      RETURNING publisher_id, publisher_name AS name
    `;
    const result = await this.db.query<{ publisher_id: string; name: string }>(sql, [
      publisherId,
      payload.name,
      payload.contactEmail,
      payload.website,
      payload.country,
    ]);
    const row = result.rows[0];
    if (!row) {
      throw new Error('Failed to create publisher.');
    }
    return row;
  }
}
