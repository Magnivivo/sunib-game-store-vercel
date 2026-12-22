import { Pool } from 'pg';
import type { PoolClient, QueryResult, QueryResultRow } from 'pg';
import { EnvConfig } from './env.js';
import { Logger } from '../utils/logger.util.js';

export class DatabaseConfig {
  private static instance: DatabaseConfig | null = null;
  private readonly pool: Pool;
  private readonly logger: Logger;

  private constructor() {
    this.logger = Logger.getInstance();
    const env = EnvConfig.getInstance().values;

    const shouldUseSsl =
      env.DATABASE_URL.includes('neon.tech') ||
      env.DATABASE_URL.includes('sslmode=require') ||
      EnvConfig.getInstance().isProduction;

    this.pool = new Pool({
      connectionString: env.DATABASE_URL,
      ssl: shouldUseSsl ? { rejectUnauthorized: false } : false,
      max: 10,
      idleTimeoutMillis: 30000,
      connectionTimeoutMillis: 10000,
    });

    this.pool.on('error', (error: Error) => {
      this.logger.error('Unexpected PostgreSQL idle client error', {
        message: error.message,
      });
    });
  }

  public static getInstance(): DatabaseConfig {
    if (!DatabaseConfig.instance) {
      DatabaseConfig.instance = new DatabaseConfig();
    }
    return DatabaseConfig.instance;
  }

  public getPool(): Pool {
    return this.pool;
  }

  public async query<T extends QueryResultRow = QueryResultRow>(
    text: string,
    params: readonly unknown[] = [],
  ): Promise<QueryResult<T>> {
    return this.pool.query<T>(text, [...params]);
  }

  public async getClient(): Promise<PoolClient> {
    return this.pool.connect();
  }

  public async checkConnection(): Promise<boolean> {
    const result = await this.pool.query<{ ok: number }>('SELECT 1 AS ok');
    return result.rows[0]?.ok === 1;
  }

  public async close(): Promise<void> {
    await this.pool.end();
  }
}
