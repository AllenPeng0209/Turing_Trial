export type GuestLoginRequest = {
  nickname: string;
  deviceId: string;
  platform: string;
  appVersion: string;
};

export type GuestLoginResponse = {
  user_id: string;
  nickname: string;
  access_token: string;
  expires_in: number;
};

export type RoomPlayerDto = {
  user_id: string;
  nickname: string;
  avatar_url?: string | null;
  is_ai: boolean;
  is_owner: boolean;
  ready: boolean;
};

export type RoomDto = {
  room_id: string;
  code?: string;
  owner_id: string;
  mode: string;
  status: 'waiting' | 'playing';
  max_players: number;
  allow_ai_fill: boolean;
  voice_enabled: boolean;
  players: RoomPlayerDto[];
};

export type StartGameResponse = {
  game_id: string;
};

export type GamePlayerDto = {
  user_id: string;
  seat: number;
  display_name: string;
  is_ai: boolean;
  alive: boolean;
  role?: string;
  alignment?: 'human' | 'ai';
};

export type GameStateDto = {
  game_id: string;
  room_id: string;
  mode: string;
  phase: 'night' | 'day' | 'voting' | 'ended';
  round: number;
  countdown: number;
  players: GamePlayerDto[];
  can_act?: {
    vote?: boolean;
    skill?: boolean;
    speak?: boolean;
  };
  chat?: Array<{
    id: string;
    from: string;
    channel: 'day' | 'night';
    text: string;
    timestamp: string;
  }>;
  host_log?: Array<{
    id: string;
    text: string;
  }>;
};
