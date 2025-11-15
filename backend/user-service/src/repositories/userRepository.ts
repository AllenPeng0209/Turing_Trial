import { PostgresClient, type UserProfile } from '@turing_trial/common';
import { v4 as uuidv4 } from 'uuid';
import { toUserProfile, type UserRow } from '../models/userRow';

interface SaveGuestOptions {
  nickname: string;
  avatarUrl?: string | null;
  deviceId: string;
  platform: UserProfile['platform'];
}

export class UserRepository {
  constructor(private readonly db: PostgresClient) { }

  async findByDeviceId(deviceId: string): Promise<UserProfile | null> {
    const result = await this.db.query<UserRow>('SELECT * FROM users WHERE device_id = $1 LIMIT 1', [
      deviceId,
    ]);

    return result.rows[0] ? toUserProfile(result.rows[0]) : null;
  }

  async findById(id: string): Promise<UserProfile | null> {
    const result = await this.db.query<UserRow>('SELECT * FROM users WHERE id = $1 LIMIT 1', [id]);
    return result.rows[0] ? toUserProfile(result.rows[0]) : null;
  }

  async saveGuest(options: SaveGuestOptions): Promise<UserProfile> {
    const id = uuidv4();
    const result = await this.db.query<UserRow>(
      `INSERT INTO users (id, nickname, avatar_url, device_id, platform, account_type, status, created_at, updated_at)
       VALUES ($1, $2, $3, $4, $5, 'guest', 'active', NOW(), NOW())
       ON CONFLICT (device_id)
       DO UPDATE SET
         nickname = EXCLUDED.nickname,
         avatar_url = EXCLUDED.avatar_url,
         platform = EXCLUDED.platform,
         updated_at = NOW()
       RETURNING *`,
      [id, options.nickname, options.avatarUrl ?? null, options.deviceId, options.platform],
    );

    return toUserProfile(result.rows[0]);
  }
}
