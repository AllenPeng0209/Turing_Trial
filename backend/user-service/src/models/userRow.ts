import type { UserProfile } from '@turing_trial/common';

export interface UserRow {
  id: string;
  nickname: string;
  avatar_url: string | null;
  device_id: string | null;
  platform: string;
  account_type: string;
  status: string;
  created_at: string;
  updated_at: string;
}

export const toUserProfile = (row: UserRow): UserProfile => ({
  id: row.id,
  nickname: row.nickname,
  avatarUrl: row.avatar_url,
  deviceId: row.device_id,
  platform: (row.platform as UserProfile['platform']) ?? 'other',
  accountType: row.account_type as UserProfile['accountType'],
  status: row.status as UserProfile['status'],
  createdAt: row.created_at,
  updatedAt: row.updated_at,
});
