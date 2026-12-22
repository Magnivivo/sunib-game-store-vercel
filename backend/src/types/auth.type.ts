export type UserRole = 'USER' | 'ADMIN';
export type Gender = 'M' | 'F';

export interface AuthTokenPayload {
  userId: string;
  username: string;
  email: string;
  role: UserRole;
  sessionId?: string;
}

export interface RegisterPayload {
  username: string;
  firstName: string;
  lastName: string;
  surname: string;
  email: string;
  phone: string;
  country: string;
  gender: Gender;
  dateOfBirth: string;
  password: string;
  confirmPassword: string;
}

export interface RegisterResponseData {
  accessToken: string;
  userId: string;
  username: string;
  email: string;
  role: UserRole;
  isVerified: boolean;
  cooldownSeconds: number;
  expiresInSeconds: number;
}

export interface LoginPayload {
  identifier: string;
  password: string;
}

export interface AuthUserSummary {
  userId: string;
  username: string;
  email: string;
  isVerified: boolean;
  role: UserRole;
}

export interface LoginResponseData {
  accessToken: string;
  requiresVerification: boolean;
  cooldownSeconds: number;
  expiresInSeconds: number;
  user: AuthUserSummary;
}

export interface VerifyEmailPayload {
  email: string;
  code: string;
}

export interface VerifyEmailResponseData {
  isVerified: boolean;
}

export interface EmailVerificationRequestPayload {
  email: string;
}

export interface ResendVerificationResponseData {
  rateLimitSeconds: number;
  cooldownSeconds: number;
  expiresInSeconds: number;
}

export interface SendVerificationEmailResponseData {
  email: string;
  provider: 'nodemailer';
  rateLimitSeconds: number;
  expiresInSeconds: number;
}

export interface UserAuthDbRow {
  user_id: string;
  username: string;
  email: string;
  password_hash: string;
  role: UserRole;
  is_verified: boolean;
}

export interface EmailVerificationDbRow {
  verification_id: number;
  user_id: string;
  email: string;
  code: string;
  expires_at: Date;
  last_sent_at: Date;
  is_used: boolean;
}
