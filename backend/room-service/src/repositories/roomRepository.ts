import type { PoolClient } from 'pg';
import { PostgresClient, type RoomSettings, type RoomSnapshot, type RoomStatus } from '@turing_trial/common';
import { v4 as uuidv4 } from 'uuid';
import { toRoomSnapshot, type RoomRow } from '../models/roomRow';
import type { RoomMemberRow } from '../models/roomMemberRow';

interface MemberProfile {
  userId: string;
  nickname: string;
  avatarUrl?: string | null;
  isAi?: boolean;
}

interface CreateRoomOptions {
  owner: MemberProfile;
  settings: RoomSettings;
  code?: string | null;
}

interface JoinRoomOptions extends MemberProfile {
  roomId: string;
  seat: number;
  isOwner?: boolean;
}

export class RoomRepository {
  constructor(private readonly db: PostgresClient) { }

  private async query<T>(text: string, params?: unknown[], client?: PoolClient) {
    if (client) {
      return client.query<T>(text, params);
    }
    return this.db.query<T>(text, params);
  }

  async createRoom(options: CreateRoomOptions): Promise<RoomSnapshot> {
    return this.db.transaction(async (client) => {
      const roomId = uuidv4();
      await client.query(
        `INSERT INTO rooms (id, code, owner_id, mode, max_players, allow_ai_fill, voice_enabled, is_private, status, created_at, updated_at)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, 'waiting', NOW(), NOW())`,
        [
          roomId,
          options.code,
          options.owner.userId,
          options.settings.mode,
          options.settings.maxPlayers,
          options.settings.allowAiFill,
          options.settings.voiceEnabled,
          options.settings.isPrivate,
        ],
      );

      await client.query(
        `INSERT INTO room_members (id, room_id, user_id, nickname, avatar_url, is_ai, seat, is_owner, ready, joined_at)
         VALUES ($1, $2, $3, $4, $5, $6, $7, true, true, NOW())`,
        [uuidv4(), roomId, options.owner.userId, options.owner.nickname, options.owner.avatarUrl ?? null, false, 1],
      );

      const snapshot = await this.getRoomSnapshot(roomId, client);
      if (!snapshot) {
        throw new Error('Failed to load room snapshot after creation');
      }
      return snapshot;
    });
  }

  async getRoomSnapshot(roomId: string, client?: PoolClient): Promise<RoomSnapshot | null> {
    const roomResult = await this.query<RoomRow>('SELECT * FROM rooms WHERE id = $1', [roomId], client);
    if (!roomResult.rows.length) return null;
    const membersResult = await this.query<RoomMemberRow>(
      'SELECT * FROM room_members WHERE room_id = $1 AND left_at IS NULL ORDER BY seat ASC',
      [roomId],
      client,
    );
    return toRoomSnapshot(roomResult.rows[0], membersResult.rows);
  }

  async getRoomByCode(code: string): Promise<RoomSnapshot | null> {
    const roomResult = await this.db.query<RoomRow>('SELECT * FROM rooms WHERE code = $1', [code]);
    if (!roomResult.rows.length) return null;
    return this.getRoomSnapshot(roomResult.rows[0].id);
  }

  async addMember(options: JoinRoomOptions): Promise<RoomMemberRow> {
    const result = await this.db.query<RoomMemberRow>(
      `INSERT INTO room_members (id, room_id, user_id, nickname, avatar_url, is_ai, seat, is_owner, ready, joined_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, false, NOW())
       RETURNING *`,
      [
        uuidv4(),
        options.roomId,
        options.userId,
        options.nickname,
        options.avatarUrl ?? null,
        options.isAi ?? false,
        options.seat,
        options.isOwner ?? false,
      ],
    );
    return result.rows[0];
  }

  async markMemberLeft(roomId: string, userId: string) {
    await this.db.query('UPDATE room_members SET left_at = NOW(), ready = false WHERE room_id = $1 AND user_id = $2 AND left_at IS NULL', [
      roomId,
      userId,
    ]);
  }

  async findActiveMember(roomId: string, userId: string): Promise<RoomMemberRow | null> {
    const result = await this.db.query<RoomMemberRow>(
      'SELECT * FROM room_members WHERE room_id = $1 AND user_id = $2 AND left_at IS NULL LIMIT 1',
      [roomId, userId],
    );
    return result.rows[0] ?? null;
  }

  async updateOwner(roomId: string, newOwnerUserId: string | null) {
    await this.db.query('UPDATE room_members SET is_owner = (user_id = $2) WHERE room_id = $1', [roomId, newOwnerUserId]);
    if (newOwnerUserId) {
      await this.db.query('UPDATE rooms SET owner_id = $2, updated_at = NOW() WHERE id = $1', [roomId, newOwnerUserId]);
    }
  }

  async setStatus(roomId: string, status: RoomStatus) {
    await this.db.query('UPDATE rooms SET status = $2, updated_at = NOW() WHERE id = $1', [roomId, status]);
  }

  async updateSettings(roomId: string, settings: Partial<RoomSettings>) {
    const assignments: string[] = [];
    const values: unknown[] = [];
    let idx = 1;
    Object.entries(settings).forEach(([key, value]) => {
      assignments.push(`${snakeCase(key)} = $${idx + 1}`);
      values.push(value);
      idx += 1;
    });
    if (!assignments.length) return;
    await this.db.query(
      `UPDATE rooms SET ${assignments.join(', ')}, updated_at = NOW() WHERE id = $1`,
      [roomId, ...values],
    );
  }

  async getNextSeat(roomId: string, client?: PoolClient) {
    const result = await this.query<{ seat: number }>('SELECT COALESCE(MAX(seat), 0) + 1 as seat FROM room_members WHERE room_id = $1', [
      roomId,
    ], client);
    return result.rows[0].seat;
  }

  async countActiveMembers(roomId: string): Promise<number> {
    const result = await this.db.query<{ count: string }>(
      'SELECT COUNT(*)::text as count FROM room_members WHERE room_id = $1 AND left_at IS NULL AND is_ai = false',
      [roomId],
    );
    return Number(result.rows[0].count);
  }

  async setReady(roomId: string, userId: string, ready: boolean) {
    await this.db.query('UPDATE room_members SET ready = $3 WHERE room_id = $1 AND user_id = $2 AND left_at IS NULL', [
      roomId,
      userId,
      ready,
    ]);
  }
}

const snakeCase = (value: string) =>
  value
    .replace(/([a-z0-9])([A-Z])/g, '$1_$2')
    .replace(/-/g, '_')
    .toLowerCase();
