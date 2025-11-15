import type { RoomSnapshot } from '@turing_trial/common';
import { RedisConnectionManager } from '@turing_trial/common';

const buildKey = (roomId: string) => `room:${roomId}:state`;

export class RoomCache {
  constructor(private readonly redis: RedisConnectionManager) { }

  async save(snapshot: RoomSnapshot) {
    await this.redis.getClient().set(buildKey(snapshot.id), JSON.stringify(snapshot), 'EX', 60 * 60);
  }

  async get(roomId: string): Promise<RoomSnapshot | null> {
    const data = await this.redis.getClient().get(buildKey(roomId));
    return data ? (JSON.parse(data) as RoomSnapshot) : null;
  }

  async remove(roomId: string) {
    await this.redis.getClient().del(buildKey(roomId));
  }
}
