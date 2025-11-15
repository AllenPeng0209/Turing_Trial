import { PostgresClient } from '@turing_trial/common';
import { v4 as uuidv4 } from 'uuid';
import type { GameRow } from '../models/gameRow';
import type { GamePlayerRow } from '../models/gamePlayerRow';

interface CreateGameOptions {
  roomId: string;
  mode: string;
  players: Array<{
    userId: string | null;
    displayName: string;
    isAi: boolean;
    seat: number;
    role: string;
    faction: string;
  }>;
}

export class GameRepository {
  constructor(private readonly db: PostgresClient) { }

  async createGame(options: CreateGameOptions) {
    return this.db.transaction(async (client) => {
      const gameId = uuidv4();
      await client.query(
        `INSERT INTO games (id, room_id, mode, status, started_at)
         VALUES ($1, $2, $3, 'running', NOW())`,
        [gameId, options.roomId, options.mode],
      );

      const players: GamePlayerRow[] = [];

      for (const player of options.players) {
        const playerId = uuidv4();
        await client.query(
          `INSERT INTO game_players (id, game_id, user_id, display_name, is_ai, seat, role, faction, alive)
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8, true)`,
          [playerId, gameId, player.userId, player.displayName, player.isAi, player.seat, player.role, player.faction],
        );
        players.push({
          id: playerId,
          game_id: gameId,
          user_id: player.userId,
          display_name: player.displayName,
          is_ai: player.isAi,
          seat: player.seat,
          role: player.role,
          faction: player.faction,
          alive: true,
          final_status: null,
        });
      }

      return { gameId, players };
    });
  }

  async getGame(gameId: string): Promise<GameRow | null> {
    const result = await this.db.query<GameRow>('SELECT * FROM games WHERE id = $1', [gameId]);
    return result.rows[0] ?? null;
  }

  async getPlayers(gameId: string): Promise<GamePlayerRow[]> {
    const result = await this.db.query<GamePlayerRow>('SELECT * FROM game_players WHERE game_id = $1 ORDER BY seat ASC', [
      gameId,
    ]);
    return result.rows;
  }

  async updatePlayerStatus(gameId: string, playerId: string, alive: boolean, finalStatus: string) {
    await this.db.query('UPDATE game_players SET alive = $3, final_status = $4 WHERE game_id = $1 AND id = $2', [
      gameId,
      playerId,
      alive,
      finalStatus,
    ]);
  }

  async completeGame(gameId: string, result: Record<string, unknown>) {
    await this.db.query('UPDATE games SET status = $2, ended_at = NOW(), result = $3 WHERE id = $1', [
      gameId,
      'ended',
      result,
    ]);
  }
}
