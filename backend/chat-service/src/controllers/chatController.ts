import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import type { ChatService } from '../services/chatService';
import { resolveSender } from '../utils/context';

const sendSchema = z.object({
  room_id: z.string().uuid(),
  game_id: z.string().uuid().optional(),
  channel: z.enum(['room', 'faction', 'system']).default('room'),
  content: z.string().min(1).max(500),
});

const historySchema = z.object({
  room_id: z.string().uuid(),
  limit: z.coerce.number().min(1).max(100).default(50),
  before: z.string().optional(),
});

export const registerChatRoutes = (app: FastifyInstance, service: ChatService) => {
  app.post('/v1/chat/messages', async (request, reply) => {
    const payload = sendSchema.parse(request.body);
    const sender = resolveSender(request);
    const message = await service.sendMessage({
      roomId: payload.room_id,
      gameId: payload.game_id,
      senderId: sender.userId,
      senderName: sender.nickname,
      isAi: sender.isAi,
      channel: payload.channel,
      content: payload.content,
    });
    return reply.status(201).send(serializeMessage(message));
  });

  app.get('/v1/chat/messages', async (request, reply) => {
    const query = historySchema.parse(request.query);
    const messages = await service.listMessages(query.room_id, query.limit, query.before);
    return reply.send(messages.map(serializeMessage));
  });
};

const serializeMessage = (message: import('@turing_trial/common').ChatMessage) => ({
  message_id: message.id,
  room_id: message.roomId,
  game_id: message.gameId ?? null,
  sender_id: message.senderId ?? null,
  sender_name: message.senderName,
  is_ai: message.isAi,
  channel: message.channel,
  content: message.content,
  created_at: message.createdAt,
});
