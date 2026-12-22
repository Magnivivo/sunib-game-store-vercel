import type { Request, Response } from 'express';
import { AdminService } from '../services/admin.service.js';
import type {
  CreateGamePayload,
  CreatePublisherPayload,
  UpdateGamePayload,
} from '../types/admin.type.js';

export class AdminController {
  private readonly adminService: AdminService;

  public constructor(adminService: AdminService = new AdminService()) {
    this.adminService = adminService;
  }

  public createGame = async (req: Request, res: Response): Promise<void> => {
    const payload = req.body as CreateGamePayload;
    const data = await this.adminService.createGame(payload);

    res.status(201).json({
      success: true,
      message: 'Game created successfully.',
      data,
    });
  };

  public updateGame = async (req: Request, res: Response): Promise<void> => {
    const gameId = String(req.params.gameId ?? '');
    const payload = req.body as UpdateGamePayload;
    await this.adminService.updateGame(gameId, payload);

    res.status(200).json({
      success: true,
      message: 'Game updated successfully.',
    });
  };

  public deleteGame = async (req: Request, res: Response): Promise<void> => {
    const gameId = String(req.params.gameId ?? '');
    await this.adminService.deleteGame(gameId);

    res.status(200).json({
      success: true,
      message: 'Game deleted successfully.',
    });
  };

  public createPublisher = async (req: Request, res: Response): Promise<void> => {
    const payload = req.body as CreatePublisherPayload;
    const data = await this.adminService.createPublisher(payload);

    res.status(201).json({
      success: true,
      message: 'Publisher created successfully.',
      data,
    });
  };
}
