export interface GameRow {
  id: string;
  room_id: string;
  mode: string;
  status: string;
  started_at: string;
  ended_at: string | null;
  result: Record<string, unknown> | null;
}
