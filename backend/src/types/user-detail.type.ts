import type { Gender } from './auth.type.js';

export interface UserProfileResponse {
  userId: string;
  username: string;
  firstName: string;
  lastName: string;
  surname: string;
  email: string;
  phone: string;
  country: string;
  gender: Gender;
  dateOfBirth: string;
  computedAge: number;
  avatarUrl: string;
  isVerified: boolean;
  memberSince: string;
}

export interface UpdateUserProfilePayload {
  username: string;
  firstName: string;
  lastName: string;
  surname: string;
  phone: string;
  country: string;
  gender: Gender;
  dateOfBirth: string;
}

export interface UpdateUserProfileResponse {
  username: string;
  computedAge: number;
}

export interface UserProfileDbRow {
  user_id: string;
  username: string;
  user_fullname: string;
  email: string;
  phone: string;
  country: string;
  gender: Gender;
  date_of_birth: string;
  computed_age: number;
  avatar_url: string;
  is_verified: boolean;
  member_since: string;
}
