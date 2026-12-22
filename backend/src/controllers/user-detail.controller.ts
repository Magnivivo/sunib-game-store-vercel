import type { Request, Response } from 'express';
import { UserDetailService } from '../services/user-detail.service.js';
import type { UpdateUserProfilePayload } from '../types/user-detail.type.js';
import { UnauthorizedError } from '../utils/error-classes.util.js';

export class UserDetailController {
  private readonly userDetailService: UserDetailService;

  public constructor(userDetailService: UserDetailService = new UserDetailService()) {
    this.userDetailService = userDetailService;
  }

  public getAccountDetails = async (req: Request, res: Response): Promise<void> => {
    if (!req.user) {
      throw new UnauthorizedError('Authentication required.');
    }
    const data = await this.userDetailService.getAccountDetails(req.user.userId);

    res.status(200).json({
      success: true,
      data,
    });
  };

  public updateAccountDetails = async (req: Request, res: Response): Promise<void> => {
    if (!req.user) {
      throw new UnauthorizedError('Authentication required.');
    }
    const payload = req.body as UpdateUserProfilePayload;
    const data = await this.userDetailService.updateAccountDetails(req.user.userId, payload);

    res.status(200).json({
      success: true,
      message: 'Profile updated successfully.',
      data,
    });
  };
}
