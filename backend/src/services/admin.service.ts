import crypto from 'node:crypto';
import { AdminRepository } from '../repositories/admin.repository.js';
import type {
  CreateGamePayload,
  CreateGameResponse,
  CreatePublisherPayload,
  CreatePublisherResponse,
  UpdateGamePayload,
} from '../types/admin.type.js';
import { BadRequestError, ConflictError, NotFoundError } from '../utils/error-classes.util.js';

export class AdminService {
  private readonly adminRepository: AdminRepository;

  public constructor(adminRepository: AdminRepository = new AdminRepository()) {
    this.adminRepository = adminRepository;
  }

  private generateGameId(): string {
    return `gm_${crypto.randomBytes(6).toString('hex')}`;
  }

  private generatePublisherId(): string {
    return `pub_${crypto.randomBytes(6).toString('hex')}`;
  }

  public async createGame(payload: CreateGamePayload): Promise<CreateGameResponse> {
    const publisherExists = await this.adminRepository.publisherExists(payload.publisherId);
    if (!publisherExists) {
      throw new BadRequestError('Referenced publisher does not exist.');
    }

    const gameId = this.generateGameId();
    const created = await this.adminRepository.createGameWithRequirements({
      gameId,
      publisherId: payload.publisherId,
      title: payload.title,
      description: payload.description,
      category: payload.category,
      tags: payload.tags,
      price: payload.price,
      systemRequirements: payload.systemRequirements,
    });

    return {
      gameId: created.game_id,
      title: created.title,
    };
  }

  public async updateGame(gameId: string, payload: UpdateGamePayload): Promise<void> {
    if (payload.publisherId !== undefined) {
      const publisherExists = await this.adminRepository.publisherExists(payload.publisherId);
      if (!publisherExists) {
        throw new BadRequestError('Referenced publisher does not exist.');
      }
    }

    const updated = await this.adminRepository.updateGame(gameId, payload);
    if (!updated) {
      throw new NotFoundError('Game not found or admin access required.');
    }
  }

  public async deleteGame(gameId: string): Promise<void> {
    const deleted = await this.adminRepository.deleteGame(gameId);
    if (!deleted) {
      throw new NotFoundError('Game not found or admin access required.');
    }
  }

  public async createPublisher(
    payload: CreatePublisherPayload,
  ): Promise<CreatePublisherResponse> {
    const exists = await this.adminRepository.publisherExistsByEmailOrName(
      payload.contactEmail,
      payload.name,
    );
    if (exists) {
      throw new ConflictError('Publisher already exists or admin access required.');
    }

    const publisherId = this.generatePublisherId();
    const created = await this.adminRepository.createPublisher(publisherId, payload);

    return {
      publisherId: created.publisher_id,
      name: created.name,
    };
  }
}
