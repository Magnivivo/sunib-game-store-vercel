import type { Request, Response } from 'express';
import { ImageService } from '../services/image.service.js';

export class ImageController {
  private readonly imageService: ImageService;

  public constructor(imageService: ImageService = new ImageService()) {
    this.imageService = imageService;
  }

  public getAllGameImages = async (_req: Request, res: Response): Promise<void> => {
    const data = await this.imageService.getAllGameImages();
    res.status(200).json({
      success: true,
      data,
    });
  };

  public getGameImages = async (req: Request, res: Response): Promise<void> => {
    const gameId = String(req.params.gameId ?? '');
    const data = await this.imageService.getGameImages(gameId);
    res.status(200).json({
      success: true,
      data,
    });
  };

  public getPublisherImages = async (req: Request, res: Response): Promise<void> => {
    const publisherId = String(req.params.publisherId ?? '');
    const data = await this.imageService.getPublisherImages(publisherId);
    res.status(200).json({
      success: true,
      data,
    });
  };

  public getPromoBannerImages = async (_req: Request, res: Response): Promise<void> => {
    const data = await this.imageService.getActivePromoBannerImages();
    res.status(200).json({
      success: true,
      data,
    });
  };
}
