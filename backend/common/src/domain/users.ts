export type AccountType = 'guest' | 'phone' | 'email' | 'third_party';
export type UserStatus = 'active' | 'banned';

export interface UserProfile {
  id: string;
  nickname: string;
  avatarUrl?: string | null;
  deviceId?: string | null;
  platform: 'ios' | 'android' | 'other';
  accountType: AccountType;
  status: UserStatus;
  createdAt: string;
  updatedAt: string;
}

export interface AccessTokenPayload {
  userId: string;
  nickname: string;
  iat: number;
  exp: number;
}
