import type { GameState } from '@turing_trial/common';
import { RedisConnectionManager } from '@turing_trial/common';

const keyFor = (gameId: string) => `game:${gameId}:state`;

export class GameStateStore {
  constructor(private readonly redis: RedisConnectionManager, private readonly ttlSeconds: number) { }

  async save(state: GameState) {
    await this.redis.getClient().set(keyFor(state.id), JSON.stringify(state), 'EX', this.ttlSeconds);
  }

  async get(gameId: string): Promise<GameState | null> {
    const data = await this.redis.getClient().get(keyFor(gameId));
    return data ? (JSON.parse(data) as GameState) : null;
  }

  async remove(gameId: string) {
    await this.redis.getClient().del(keyFor(gameId));
  }
}
