import type { Server } from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import cors from 'cors';
import express from 'express';
import type { Express } from 'express';
import { DatabaseConfig } from './config/database.js';
import { EnvConfig } from './config/env.js';
import { ErrorHandlerMiddleware } from './middlewares/error-handler.middleware.js';
import { RateLimiterMiddleware } from './middlewares/rate-limiter.middleware.js';
import { ApiRoutes } from './routes/index.js';
import { Logger } from './utils/logger.util.js';

export class ServerApp {
  private readonly app: Express;
  private readonly envConfig: EnvConfig;
  private readonly logger: Logger;
  private readonly errorHandler: ErrorHandlerMiddleware;
  private readonly rateLimiter: RateLimiterMiddleware;
  private server: Server | null = null;

  public constructor(apiRoutes?: ApiRoutes) {
    this.envConfig = EnvConfig.getInstance();
    this.logger = Logger.getInstance();
    this.errorHandler = new ErrorHandlerMiddleware();
    this.rateLimiter = new RateLimiterMiddleware();
    this.app = express();

    this.configureMiddlewares();
    this.configureRoutes(apiRoutes ?? new ApiRoutes());
    this.configureErrorHandling();
  }

  private configureMiddlewares(): void {
    const corsOrigin = this.envConfig.values.CORS_ORIGIN;
    const allowedOrigins =
      corsOrigin === '*'
        ? true
        : corsOrigin.split(',').map((origin) => origin.trim());

    this.app.set('trust proxy', 1);
    this.app.use(
      cors({
        origin: allowedOrigins,
        credentials: true,
      }),
    );
    this.app.use(express.json({ limit: '1mb' }));
    this.app.use(express.urlencoded({ extended: true }));
    this.app.use('/api', this.rateLimiter.apiLimiter());
  }

  private configureRoutes(apiRoutes: ApiRoutes): void {
    this.app.get('/', (_req, res) => {
      res.status(200).json({
        success: true,
        message: 'Welcome to Sunib Game Store REST API.',
        data: {
          health: '/api/health',
        },
      });
    });

    this.app.use('/api', apiRoutes.getRouter());
  }

  private configureErrorHandling(): void {
    this.app.use(this.errorHandler.notFound);
    this.app.use(this.errorHandler.handle);
  }

  public getApp(): Express {
    return this.app;
  }

  public start(): Server {
    const port = this.envConfig.values.PORT;
    this.server = this.app.listen(port, () => {
      this.logger.info(`Sunib Game Store API listening on port ${port}`, {
        env: this.envConfig.values.NODE_ENV,
      });
    });

    this.registerShutdownHooks();
    return this.server;
  }

  private registerShutdownHooks(): void {
    const shutdown = async (signal: string): Promise<void> => {
      this.logger.info(`Received ${signal}. Shutting down gracefully...`);
      if (this.server) {
        await new Promise<void>((resolve) => {
          this.server?.close(() => resolve());
        });
      }
      await DatabaseConfig.getInstance().close();
      process.exit(0);
    };

    process.on('SIGINT', () => {
      void shutdown('SIGINT');
    });
    process.on('SIGTERM', () => {
      void shutdown('SIGTERM');
    });
  }
}

const isMainModule =
  process.argv[1] !== undefined &&
  path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);

if (isMainModule) {
  const serverApp = new ServerApp();
  serverApp.start();
}
