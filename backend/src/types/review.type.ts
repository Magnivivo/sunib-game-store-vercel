export interface ReviewItem {
  reviewId: string;
  username: string;
  rating: number;
  comment: string;
  createdAt: string;
}

export interface GameReviewsResponse {
  averageRating: number;
  totalReviews: number;
  reviews: ReviewItem[];
}

export interface CreateReviewPayload {
  rating: number;
  comment: string;
}

export interface CreateReviewResponse {
  reviewId: string;
  gameId: string;
  username: string;
  rating: number;
  comment: string;
  createdAt: string;
}

export interface UpdateReviewPayload {
  rating: number;
  comment: string;
}

export interface UpdateReviewResponse {
  reviewId: string;
  rating: number;
  comment: string;
}

export interface ReviewDbRow {
  review_id: string;
  game_id: string;
  user_id: string;
  username: string;
  rating: number;
  comment: string;
  created_at: string;
}

export interface ReviewOwnerDbRow {
  review_id: string;
  game_id: string;
  user_id: string;
}
