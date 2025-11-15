import type { RoomSettings, RoomSnapshot, RoomStatus } from '@turing_trial/common';
import type { RoomMemberRow } from './roomMemberRow';

export interface RoomRow {
  id: string;
  code: string | null;
  owner_id: string;
  mode: string;
  max_players: number;
  allow_ai_fill: boolean;
  voice_enabled: boolean;
  is_private: boolean;
  status: RoomStatus;
  created_at: string;
  updated_at: string;
}

export const toRoomSnapshot = (row: RoomRow, members: RoomMemberRow[]): RoomSnapshot => ({
  id: row.id,
  code: row.code,
  ownerId: row.owner_id,
  mode: row.mode as RoomSettings['mode'],
  maxPlayers: row.max_players,
  allowAiFill: row.allow_ai_fill,
  voiceEnabled: row.voice_enabled,
  isPrivate: row.is_private,
  status: row.status,
  createdAt: row.created_at,
  updatedAt: row.updated_at,
  members: members.map((member) => ({
    userId: member.user_id,
    nickname: member.nickname,
    avatarUrl: member.avatar_url,
    isAi: member.is_ai,
    isOwner: member.is_owner,
    ready: member.ready,
    seat: member.seat,
    joinedAt: member.joined_at,
  })),
});
