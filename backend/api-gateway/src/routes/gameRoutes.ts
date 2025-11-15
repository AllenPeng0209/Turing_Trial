import type { FastifyInstance } from 'fastify';
import type { GatewayClients } from '../clients';
import { buildUserHeaders } from '../middleware/userHeaders';

export const registerGameRoutes = (app: FastifyInstance, clients: GatewayClients) => {
  app.get('/v1/games/:gameId/state', async (request, reply) => {
    const { gameId } = request.params as { gameId: string };
    const response = await clients.game.send({ method: 'GET', path: `/v1/games/${gameId}/state`, headers: buildUserHeaders(request) });
    return reply.send(response);
  });

  app.post('/v1/games/:gameId/advance', async (request, reply) => {
    const { gameId } = request.params as { gameId: string };
    const response = await clients.game.send({ method: 'POST', path: `/v1/games/${gameId}/advance`, headers: buildUserHeaders(request) });
    return reply.send(response);
  });

  app.post('/v1/games/:gameId/actions/vote', async (request, reply) => {
    const { gameId } = request.params as { gameId: string };
    const response = await clients.game.send({
      method: 'POST',
      path: `/v1/games/${gameId}/actions/vote`,
      headers: buildUserHeaders(request),
      body: request.body,
    });
    return reply.send(response);
  });

  app.post('/v1/games/:gameId/actions/skill', async (request, reply) => {
    const { gameId } = request.params as { gameId: string };
    const response = await clients.game.send({
      method: 'POST',
      path: `/v1/games/${gameId}/actions/skill`,
      headers: buildUserHeaders(request),
      body: request.body,
    });
    return reply.send(response);
  });
};
