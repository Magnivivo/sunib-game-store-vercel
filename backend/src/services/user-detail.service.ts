import { UserDetailRepository } from '../repositories/user-detail.repository.js';
import type {
  UpdateUserProfilePayload,
  UpdateUserProfileResponse,
  UserProfileResponse,
} from '../types/user-detail.type.js';
import { ConflictError, NotFoundError } from '../utils/error-classes.util.js';
<<<<<<< HEAD
<<<<<<< HEAD
=======
import { resolveImageUrl } from '../utils/storage.util.js';
>>>>>>> upstream/main
=======
import { StorageUtil } from '../utils/storage.util.js';
>>>>>>> upstream/main

export class UserDetailService {
  private readonly userDetailRepository: UserDetailRepository;

  public constructor(
    userDetailRepository: UserDetailRepository = new UserDetailRepository(),
  ) {
    this.userDetailRepository = userDetailRepository;
  }

  private splitFullName(fullName: string): {
    firstName: string;
    lastName: string;
    surname: string;
  } {
    const parts = fullName
      .trim()
      .split(/\s+/)
      .filter((part) => part.length > 0);

    if (parts.length === 0) {
      return { firstName: '', lastName: '', surname: '' };
    }
    if (parts.length === 1) {
      return { firstName: parts[0] ?? '', lastName: '', surname: '' };
    }
    if (parts.length === 2) {
      const last = parts[1] ?? '';
      return { firstName: parts[0] ?? '', lastName: last, surname: last };
    }
    return {
      firstName: parts[0] ?? '',
      lastName: parts.slice(1, -1).join(' '),
      surname: parts[parts.length - 1] ?? '',
    };
  }

  private buildFullName(firstName: string, lastName: string, surname: string): string {
    const parts = [firstName.trim(), lastName.trim()];
    if (surname.trim().toLowerCase() !== lastName.trim().toLowerCase()) {
      parts.push(surname.trim());
    }
    return parts.filter((part) => part.length > 0).join(' ').slice(0, 150);
  }

  public async getAccountDetails(userId: string): Promise<UserProfileResponse> {
    const profile = await this.userDetailRepository.findProfileById(userId);
    if (!profile) {
      throw new NotFoundError('User profile not found.');
    }

    const { firstName, lastName, surname } = this.splitFullName(profile.user_fullname);

    return {
      userId: profile.user_id,
      username: profile.username,
      firstName,
      lastName,
      surname,
      email: profile.email,
      phone: profile.phone,
      country: profile.country,
      gender: profile.gender,
      dateOfBirth: profile.date_of_birth,
      computedAge: Number(profile.computed_age),
<<<<<<< HEAD
<<<<<<< HEAD
      avatarUrl: profile.avatar_url || '/assets/images/defaults/default-avatar.png',
=======
      avatarUrl: resolveImageUrl(
=======
      avatarUrl: StorageUtil.resolveImageUrl(
>>>>>>> upstream/main
        profile.avatar_url || '/assets/images/defaults/default-avatar.png',
      ),
>>>>>>> upstream/main
      isVerified: Boolean(profile.is_verified),
      memberSince: profile.member_since,
    };
  }

  public async updateAccountDetails(
    userId: string,
    payload: UpdateUserProfilePayload,
  ): Promise<UpdateUserProfileResponse> {
    const isTaken = await this.userDetailRepository.isUsernameTakenByAnotherUser(
      payload.username,
      userId,
    );
    if (isTaken) {
      throw new ConflictError('Username is already taken or input data is invalid.');
    }

    const fullName = this.buildFullName(payload.firstName, payload.lastName, payload.surname);
    const updated = await this.userDetailRepository.updateProfile(userId, {
      username: payload.username,
      fullName,
      phone: payload.phone,
      country: payload.country,
      gender: payload.gender,
      dateOfBirth: payload.dateOfBirth,
    });
    if (!updated) {
      throw new NotFoundError('User profile not found.');
    }

    return {
      username: updated.username,
      computedAge: Number(updated.computed_age),
    };
  }
}
