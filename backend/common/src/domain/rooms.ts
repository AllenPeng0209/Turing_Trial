export type RoomMode = 'turing_kill';
export type RoomStatus = 'waiting' | 'playing' | 'closed';

export interface RoomSettings {
  mode: RoomMode;
  maxPlayers: number;
  allowAiFill: boolean;
  voiceEnabled: boolean;
  isPrivate: boolean;
}

export interface RoomSummary extends RoomSettings {
  id: string;
  code?: string | null;
  ownerId: string;
  status: RoomStatus;
  createdAt: string;
  updatedAt: string;
}

export interface RoomMemberState {
  userId: string;
  nickname: string;
  avatarUrl?: string | null;
  isAi: boolean;
  isOwner: boolean;
  ready: boolean;
  seat: number;
  joinedAt: string;
}

export interface RoomSnapshot extends RoomSummary {
  members: RoomMemberState[];
}
