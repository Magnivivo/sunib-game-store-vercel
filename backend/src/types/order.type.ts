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
  discount_percent: number;
}

export interface OrderHistoryDbRow {
  order_id: string;
  game_id: string;
  game_title: string;
  publisher_name: string;
  amount_paid: number;
  payment_method: string;
  payment_status: PaymentStatus;
  purchased_at: string;
}
