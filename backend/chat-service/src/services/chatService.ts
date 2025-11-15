import { EVENT_TOPICS, EventPublisher, nowIso, type ChatMessage } from '@turing_trial/common';
import { ChatRepository } from '../repositories/chatRepository';

export interface SendMessageInput {
  roomId: string;
  gameId?: string | null;
  senderId?: string | null;
  senderName: string;
  isAi?: boolean;
  channel: ChatMessage['channel'];
  content: string;
}

export class ChatService {
  constructor(private readonly repository: ChatRepository, private readonly publisher: EventPublisher) { }

  async sendMessage(input: SendMessageInput) {
    const message = await this.repository.createMessage({
      roomId: input.roomId,
      gameId: input.gameId,
      senderId: input.senderId,
      senderName: input.senderName,
      isAi: input.isAi ?? false,
      channel: input.channel,
      content: input.content,
    });

    await this.publisher.publish(EVENT_TOPICS.chat, {
      type: 'CHAT_MESSAGE_CREATED',
      payload: message,
      roomId: message.roomId,
      gameId: message.gameId ?? undefined,
      timestamp: nowIso(),
    });

    return message;
  }

  async listMessages(roomId: string, limit?: number, before?: string) {
    return this.repository.listMessages(roomId, limit, before);
  }
}
