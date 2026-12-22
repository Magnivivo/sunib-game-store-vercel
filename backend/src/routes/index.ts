import { Router } from 'express';
import { AdminRoutes } from './admin.route.js';
import { AuthRoutes } from './auth.route.js';
import { GameRoutes } from './game.route.js';
import { HealthRoutes } from './health.route.js';
import { ImageRoutes } from './image.route.js';
import { LibraryRoutes } from './library.route.js';
import { OrderRoutes } from './order.route.js';
import { PublisherRoutes } from './publisher.route.js';
import { ReviewRoutes } from './review.route.js';
import { UserDetailRoutes } from './user-detail.route.js';
import { WishlistRoutes } from './wishlist.route.js';

export {
  AdminRoutes,
  AuthRoutes,
  GameRoutes,
  HealthRoutes,
  ImageRoutes,
  LibraryRoutes,
  OrderRoutes,
  PublisherRoutes,
  ReviewRoutes,
  UserDetailRoutes,
  WishlistRoutes,
};

export class ApiRoutes {
  private readonly router: Router;

  public constructor(
    healthRoutes: HealthRoutes = new HealthRoutes(),
    authRoutes: AuthRoutes = new AuthRoutes(),
    gameRoutes: GameRoutes = new GameRoutes(),
    imageRoutes: ImageRoutes = new ImageRoutes(),
    reviewRoutes: ReviewRoutes = new ReviewRoutes(),
    publisherRoutes: PublisherRoutes = new PublisherRoutes(),
    wishlistRoutes: WishlistRoutes = new WishlistRoutes(),
    orderRoutes: OrderRoutes = new OrderRoutes(),
    libraryRoutes: LibraryRoutes = new LibraryRoutes(),
    userDetailRoutes: UserDetailRoutes = new UserDetailRoutes(),
    adminRoutes: AdminRoutes = new AdminRoutes(),
  ) {
    this.router = Router();

    this.router.use('/health', healthRoutes.getRouter());
    this.router.use('/auth', authRoutes.getRouter());
    this.router.use('/games', reviewRoutes.getRouter());
    this.router.use('/games', gameRoutes.getRouter());
    this.router.use('/images', imageRoutes.getRouter());
    this.router.use('/publishers', publisherRoutes.getRouter());
    this.router.use('/wishlist', wishlistRoutes.getRouter());
    this.router.use('/orders', orderRoutes.getRouter());
    this.router.use('/library', libraryRoutes.getRouter());
    this.router.use('/users', userDetailRoutes.getRouter());
    this.router.use('/admin', adminRoutes.getRouter());
  }

  public getRouter(): Router {
    return this.router;
  }
}
