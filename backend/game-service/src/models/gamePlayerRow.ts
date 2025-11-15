export interface GamePlayerRow {
  id: string;
  game_id: string;
  user_id: string | null;
  display_name: string;
  is_ai: boolean;
  seat: number;
  role: string;
  faction: string;
  alive: boolean;
  final_status: string | null;
}
