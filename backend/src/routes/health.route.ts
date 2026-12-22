import { Router } from 'express';
import { HealthController } from '../controllers/health.controller.js';
import { AsyncHandler } from '../utils/async-handler.util.js';

export class HealthRoutes {
  private readonly router: Router;
  private readonly healthController: HealthController;

  public constructor(healthController: HealthController = new HealthController()) {
    this.router = Router();
    this.healthController = healthController;
    this.initializeRoutes();
  }

  private initializeRoutes(): void {
    this.router.get('/', AsyncHandler.wrap(this.healthController.getHealth));
  }

  public getRouter(): Router {
    return this.router;
  }
}
