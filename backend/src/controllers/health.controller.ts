import type { Request, Response } from 'express';
import { DatabaseConfig } from '../config/database.js';

export class HealthController {
  private readonly db: DatabaseConfig;

  public constructor(db: DatabaseConfig = DatabaseConfig.getInstance()) {
    this.db = db;
  }

  public getHealth = async (_req: Request, res: Response): Promise<void> => {
    let isDatabaseConnected = false;
    try {
      isDatabaseConnected = await this.db.checkConnection();
    } catch {
      isDatabaseConnected = false;
    }

    const statusCode = isDatabaseConnected ? 200 : 503;

    res.status(statusCode).json({
      success: isDatabaseConnected,
      message: isDatabaseConnected
        ? 'Sunib Game Store API is healthy.'
        : 'Database connection unavailable.',
      data: {
        status: isDatabaseConnected ? 'ok' : 'degraded',
        database: isDatabaseConnected ? 'connected' : 'disconnected',
        uptimeSeconds: Math.floor(process.uptime()),
        timestamp: new Date().toISOString(),
      },
    });
  };
}
