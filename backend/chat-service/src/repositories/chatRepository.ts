import { PostgresClient } from '@turing_trial/common';
import type { ChatMessage } from '@turing_trial/common';
import { v4 as uuidv4 } from 'uuid';

interface ChatMessageRow {
  id: string;
  room_id: string;
  game_id: string | null;
  sender_id: string | null;
  sender_name: string;
  is_ai: boolean;
  channel: string;
  content: string;
  created_at: string;
}

interface CreateMessageInput {
  roomId: string;
  gameId?: string | null;
  senderId?: string | null;
  senderName: string;
  isAi: boolean;
  channel: ChatMessage['channel'];
  content: string;
}

export class ChatRepository {
  constructor(private readonly db: PostgresClient) { }

  async createMessage(input: CreateMessageInput): Promise<ChatMessage> {
    const id = uuidv4();
    const result = await this.db.query<ChatMessageRow>(
      `INSERT INTO chat_messages (id, room_id, game_id, sender_id, sender_name, is_ai, channel, content, created_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, NOW()) RETURNING *`,
      [
        id,
        input.roomId,
        input.gameId ?? null,
        input.senderId ?? null,
        input.senderName,
        input.isAi,
        input.channel,
        input.content,
      ],
    );
    return this.toDomain(result.rows[0]);
  }

  async listMessages(roomId: string, limit = 50, before?: string) {
    const params: unknown[] = [roomId];
    let query = 'SELECT * FROM chat_messages WHERE room_id = $1';
    if (before) {
      params.push(before);
      query += ` AND created_at < $${params.length}`;
    }
    params.push(limit);
    query += ` ORDER BY created_at DESC LIMIT $${params.length}`;
    const result = await this.db.query<ChatMessageRow>(query, params);
    return result.rows.map((row) => this.toDomain(row));
  }

  private toDomain(row: ChatMessageRow): ChatMessage {
    return {
      id: row.id,
      roomId: row.room_id,
      gameId: row.game_id,
      senderId: row.sender_id,
      senderName: row.sender_name,
      isAi: row.is_ai,
      channel: row.channel as ChatMessage['channel'],
      content: row.content,
      createdAt: row.created_at,
    };
  }
}
