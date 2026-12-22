import type { Request, Response } from 'express';
import { PublisherService } from '../services/publisher.service.js';

export class PublisherController {
  private readonly publisherService: PublisherService;

  public constructor(publisherService: PublisherService = new PublisherService()) {
    this.publisherService = publisherService;
  }

  public listPublishers = async (_req: Request, res: Response): Promise<void> => {
    const data = await this.publisherService.listPublishers();

    res.status(200).json({
      success: true,
      data,
    });
  };

  public getPublisherProfile = async (req: Request, res: Response): Promise<void> => {
    const publisherId = String(req.params.publisherId ?? '');
    const data = await this.publisherService.getPublisherProfile(publisherId, req.user?.userId);

    res.status(200).json({
      success: true,
      data,
    });
  };
}
