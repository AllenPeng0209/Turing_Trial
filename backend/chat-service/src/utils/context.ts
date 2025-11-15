import type { FastifyRequest } from 'fastify';
import { AppError } from '@turing_trial/common';

export const resolveSender = (request: FastifyRequest) => {
  const userId = request.headers['x-user-id'];
  if (!userId || Array.isArray(userId)) {
    throw new AppError({ code: 'UNAUTHORIZED', statusCode: 401, message: '缺少用户身份' });
  }
  const nicknameHeader = request.headers['x-user-nickname'];
  const nickname = typeof nicknameHeader === 'string' ? nicknameHeader : '匿名玩家';
  const isAiHeader = request.headers['x-sender-ai'];
  const isAi = typeof isAiHeader === 'string' ? isAiHeader === 'true' : false;
  return { userId, nickname, isAi };
};
