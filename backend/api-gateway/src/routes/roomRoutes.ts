import type { FastifyInstance } from 'fastify';
import type { GatewayClients } from '../clients';
import { buildUserHeaders } from '../middleware/userHeaders';

export const registerRoomRoutes = (app: FastifyInstance, clients: GatewayClients) => {
  app.post('/v1/rooms', async (request, reply) => {
    const response = await clients.room.send({
      method: 'POST',
      path: '/v1/rooms',
      body: request.body,
      headers: buildUserHeaders(request),
    });
    return reply.status(201).send(response);
  });

  app.get('/v1/rooms/:roomId', async (request, reply) => {
    const { roomId } = request.params as { roomId: string };
    const response = await clients.room.send({
      method: 'GET',
      path: `/v1/rooms/${roomId}`,
      headers: buildUserHeaders(request),
    });
    return reply.send(response);
  });

  app.post('/v1/rooms/:roomId/join', async (request, reply) => {
    const { roomId } = request.params as { roomId: string };
    const response = await clients.room.send({
      method: 'POST',
      path: `/v1/rooms/${roomId}/join`,
      headers: buildUserHeaders(request),
      body: request.body,
    });
    return reply.send(response);
  });

  app.post('/v1/rooms/join_by_code', async (request, reply) => {
    const response = await clients.room.send({
      method: 'POST',
      path: '/v1/rooms/join_by_code',
      headers: buildUserHeaders(request),
      body: request.body,
    });
    return reply.send(response);
  });

  app.post('/v1/rooms/:roomId/leave', async (request, reply) => {
    const { roomId } = request.params as { roomId: string };
    const response = await clients.room.send({
      method: 'POST',
      path: `/v1/rooms/${roomId}/leave`,
      headers: buildUserHeaders(request),
    });
    if (!response) {
      return reply.status(204).send();
    }
    return reply.send(response);
  });

  app.post('/v1/rooms/:roomId/ready', async (request, reply) => {
    const { roomId } = request.params as { roomId: string };
    const response = await clients.room.send({
      method: 'POST',
      path: `/v1/rooms/${roomId}/ready`,
      headers: buildUserHeaders(request),
      body: request.body,
    });
    return reply.send(response);
  });

  app.post('/v1/rooms/:roomId/start', async (request, reply) => {
    const { roomId } = request.params as { roomId: string };
    const response = await clients.room.send({
      method: 'POST',
      path: `/v1/rooms/${roomId}/start`,
      headers: buildUserHeaders(request),
    });
    return reply.send(response);
  });
};
