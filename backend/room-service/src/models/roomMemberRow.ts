export interface RoomMemberRow {
  id: string;
  room_id: string;
  user_id: string;
  nickname: string;
  avatar_url: string | null;
  is_ai: boolean;
  seat: number;
  is_owner: boolean;
  ready: boolean;
  joined_at: string;
  left_at: string | null;
}
