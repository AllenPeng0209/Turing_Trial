import type { FastifyInstance } from 'fastify';
import type { GatewayClients } from '../clients';
import { buildUserHeaders } from '../middleware/userHeaders';

export const registerChatRoutes = (app: FastifyInstance, clients: GatewayClients) => {
  app.get('/v1/chat/messages', async (request, reply) => {
    const queryParams = request.query as Record<string, string | number | undefined>;
    const queryString = new URLSearchParams(
      Object.entries(queryParams ?? {})
        .filter(([, value]) => value !== undefined)
        .map(([key, value]) => [key, String(value)]),
    ).toString();
    const path = queryString ? `/v1/chat/messages?${queryString}` : '/v1/chat/messages';
    const response = await clients.chat.send({ method: 'GET', path, headers: buildUserHeaders(request) });
    return reply.send(response);
  });

  app.post('/v1/chat/messages', async (request, reply) => {
    const response = await clients.chat.send({
      method: 'POST',
      path: '/v1/chat/messages',
      headers: buildUserHeaders(request),
      body: request.body,
    });
    return reply.status(201).send(response);
  });
};
