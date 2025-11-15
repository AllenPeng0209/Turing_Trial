import type { FastifyRequest } from 'fastify';

export const buildUserHeaders = (request: FastifyRequest) => {
  if (!request.user) return {};
  return {
    'x-user-id': request.user.userId,
    'x-user-nickname': request.user.nickname,
  };
};
