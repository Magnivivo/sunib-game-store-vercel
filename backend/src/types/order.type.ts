export type PaymentMethod = 'credit_card' | 'e_wallet';
export type WalletProvider = 'GoPay' | 'OVO' | 'QRIS';
export type CardBrand = 'Visa' | 'Mastercard' | 'Amex' | 'JCB' | 'Other';
export type PaymentStatus = 'PENDING' | 'PAID' | 'FAILED' | 'REFUNDED';

export interface PaymentDetails {
  cardholderName?: string | undefined;
  cardBrand?: CardBrand | undefined;
  cardNumberLast4?: string | undefined;
  expiryMonth?: number | undefined;
  expiryYear?: number | undefined;
  provider?: WalletProvider | undefined;
  phoneNumber?: string | undefined;
}

export interface CheckoutSummaryResponse {
  gameId: string;
  title: string;
  publisherName: string;
  publisherCountry: string;
  thumbnailUrl: string;
  licensePrice: number;
  discountPercent: number;
  discountAmount: number;
  taxRate: number;
  taxAmount: number;
  platformFee: number;
  totalAmount: number;
}

export interface CheckoutPayload {
  gameId: string;
  paymentMethod: PaymentMethod;
  paymentDetails?: PaymentDetails | undefined;
}

export interface CheckoutResponse {
  orderId: string;
  gameId: string;
  gameTitle: string;
  licensePrice: number;
  discountPercent: number;
  discountAmount: number;
  taxRate: number;
  taxAmount: number;
  amountPaid: number;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  purchasedAt: string;
}

export interface OrderHistoryItem {
  orderId: string;
  gameId: string;
  gameTitle: string;
  publisherName: string;
  thumbnailUrl: string;
  amountPaid: number;
  paymentMethod: string;
  status: PaymentStatus;
  purchasedAt: string;
}

export interface OrderDetailResponse {
  orderId: string;
  paymentId: string | null;
  gameId: string;
  gameTitle: string;
  gameCategory: string;
  thumbnailUrl: string;
  publisherId: string;
  publisherName: string;
  publisherCountry: string;
  licensePrice: number;
  discountPercent: number;
  discountAmount: number;
  taxRate: number;
  taxAmount: number;
  platformFee: number;
  amountPaid: number;
  paymentMethod: string;
  status: PaymentStatus;
  purchasedAt: string;
  paidAt: string | null;
  buyerUsername: string;
  buyerEmail: string;
}

export interface CheckoutGameDbRow {
  game_id: string;
  title: string;
  publisher_name: string;
  publisher_country: string;
  thumbnail_url: string;
  price: number;
  discount_percent: number;
}

export interface OrderHistoryDbRow {
  order_id: string;
  game_id: string;
  game_title: string;
  publisher_name: string;
  thumbnail_url: string;
  amount_paid: number;
  payment_method: string;
  payment_status: PaymentStatus;
  purchased_at: string;
}

export interface OrderDetailDbRow {
  order_id: string;
  payment_id: string | null;
  game_id: string;
  game_title: string;
  game_category: string;
  thumbnail_url: string;
  publisher_id: string;
  publisher_name: string;
  publisher_country: string;
  license_price: number;
  discount_percent: number;
  amount_paid: number;
  payment_method: string;
  payment_status: PaymentStatus;
  purchased_at: string;
  paid_at: string | null;
  buyer_username: string;
  buyer_email: string;
}
