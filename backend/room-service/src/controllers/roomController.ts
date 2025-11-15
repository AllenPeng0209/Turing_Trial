import type { FastifyInstance } from 'fastify';
import type { RoomSnapshot } from '@turing_trial/common';
import { z } from 'zod';
import type { RoomService } from '../services/roomService';
import { resolveUserContext } from '../utils/context';

const roomSettingsSchema = z.object({
  mode: z.enum(['turing_kill']).default('turing_kill'),
  max_players: z.coerce.number().int().min(4).max(8),
  allow_ai_fill: z.coerce.boolean().default(true),
  voice_enabled: z.coerce.boolean().default(false),
  is_private: z.coerce.boolean().default(true),
});

const readySchema = z.object({ ready: z.boolean() });
const joinByCodeSchema = z.object({ code: z.string().length(6) });

export const registerRoomRoutes = (app: FastifyInstance, roomService: RoomService) => {
  app.post('/v1/rooms', async (request, reply) => {
    const user = resolveUserContext(request);
    const body = roomSettingsSchema.parse(request.body ?? {});
    const room = await roomService.createRoom(user, {
      mode: body.mode,
      maxPlayers: body.max_players,
      allowAiFill: body.allow_ai_fill,
      voiceEnabled: body.voice_enabled,
      isPrivate: body.is_private,
    });
    return reply.status(201).send(serializeRoom(room));
  });

  app.get('/v1/rooms/:roomId', async (request, reply) => {
    const { roomId } = request.params as { roomId: string };
    const room = await roomService.getRoom(roomId);
    return reply.send(serializeRoom(room));
  });

  app.post('/v1/rooms/:roomId/join', async (request, reply) => {
    const user = resolveUserContext(request);
    const { roomId } = request.params as { roomId: string };
    const room = await roomService.joinRoom(roomId, user);
    return reply.send(serializeRoom(room));
  });

  app.post('/v1/rooms/join_by_code', async (request, reply) => {
    const user = resolveUserContext(request);
    const body = joinByCodeSchema.parse(request.body);
    const room = await roomService.joinRoomByCode(body.code.toUpperCase(), user);
    return reply.send(serializeRoom(room));
  });

  app.post('/v1/rooms/:roomId/leave', async (request, reply) => {
    const user = resolveUserContext(request);
    const { roomId } = request.params as { roomId: string };
    const room = await roomService.leaveRoom(roomId, user.userId);
    if (!room) {
      return reply.status(204).send();
    }
    return reply.send(serializeRoom(room));
  });

  app.post('/v1/rooms/:roomId/ready', async (request, reply) => {
    const user = resolveUserContext(request);
    const { roomId } = request.params as { roomId: string };
    const body = readySchema.parse(request.body ?? {});
    const room = await roomService.setReady(roomId, user.userId, body.ready);
    return reply.send(serializeRoom(room));
  });

  app.post('/v1/rooms/:roomId/start', async (request, reply) => {
    const user = resolveUserContext(request);
    const { roomId } = request.params as { roomId: string };
    const room = await roomService.startGame(roomId, user.userId);
    return reply.send(serializeRoom(room));
  });
};

const serializeRoom = (room: RoomSnapshot) => ({
  room_id: room.id,
  code: room.code,
  owner_id: room.ownerId,
  mode: room.mode,
  max_players: room.maxPlayers,
  allow_ai_fill: room.allowAiFill,
  voice_enabled: room.voiceEnabled,
  is_private: room.isPrivate,
  status: room.status,
  members: room.members.map((member) => ({
    user_id: member.userId,
    nickname: member.nickname,
    avatar_url: member.avatarUrl ?? null,
    is_ai: member.isAi,
    is_owner: member.isOwner,
    ready: member.ready,
    seat: member.seat,
  })),
});
