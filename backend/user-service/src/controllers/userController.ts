import type { FastifyInstance } from 'fastify';
import { notFound } from '@turing_trial/common';
import type { UserRepository } from '../repositories/userRepository';

export const registerUserRoutes = (app: FastifyInstance, repository: UserRepository) => {
  app.get('/v1/users/:id', async (request, reply) => {
    const { id } = request.params as { id: string };
    const user = await repository.findById(id);
    if (!user) {
      throw notFound('用户不存在');
    }

    return reply.send({
      user_id: user.id,
      nickname: user.nickname,
      avatar_url: user.avatarUrl ?? null,
      platform: user.platform,
      status: user.status,
      created_at: user.createdAt,
    });
  });
};
