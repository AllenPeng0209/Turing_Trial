import type { FastifyInstance } from 'fastify';
import type { GatewayClients } from '../clients';

export const registerAuthRoutes = (app: FastifyInstance, clients: GatewayClients) => {
  app.post('/v1/auth/guest', async (request, reply) => {
    const response = await clients.user.send({ method: 'POST', path: '/v1/auth/guest', body: request.body });
    return reply.send(response);
  });
};
