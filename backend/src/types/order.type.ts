export type PaymentMethod = 'CREDIT_CARD' | 'E_WALLET' | 'GOPAY' | 'OVO' | 'QRIS';
export type PaymentStatus = 'PENDING' | 'PAID' | 'FAILED' | 'REFUNDED';

export interface PaymentDetails {
  cardholderName?: string | undefined;
  cardNumberLast4?: string | undefined;
  provider?: string | undefined;
  phoneNumber?: string | undefined;
}

export interface CheckoutSummaryResponse {
  gameId: string;
  title: string;
  publisherName: string;
  publisherCountry: string;
  licensePrice: number;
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
  amountPaid: number;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  purchasedAt: string;
}

export interface OrderHistoryItem {
  orderId: string;
  gameTitle: string;
  publisherName: string;
  amountPaid: number;
  paymentMethod: string;
  status: PaymentStatus;
  purchasedAt: string;
}

export interface CheckoutGameDbRow {
  game_id: string;
  title: string;
  publisher_name: string;
  publisher_country: string;
  price: number;
}

export interface OrderHistoryDbRow {
  order_id: string;
  game_title: string;
  publisher_name: string;
  amount_paid: number;
  payment_method: string;
  payment_status: PaymentStatus;
  purchased_at: string;
}
