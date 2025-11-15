import type { FastifyRequest } from 'fastify';
import { AppError } from '@turing_trial/common';

export const resolveUserId = (request: FastifyRequest) => {
  const userId = request.headers['x-user-id'];
  if (!userId || Array.isArray(userId)) {
    throw new AppError({ code: 'UNAUTHORIZED', statusCode: 401, message: '缺少用户身份' });
  }
  return userId;
};
