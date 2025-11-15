export type ServerEvent = {
  type: string;
  room_id?: string | null;
  game_id?: string | null;
  payload?: unknown;
};

export type ClientEvent = {
  type: string;
  room_id?: string | null;
  game_id?: string | null;
  payload?: unknown;
};
