import type { FastifyRequest } from 'fastify';
import { AppError } from '@turing_trial/common';
import type { UserContext } from '../services/roomService';

export const resolveUserContext = (request: FastifyRequest): UserContext => {
  const userId = request.headers['x-user-id'];
  if (!userId || Array.isArray(userId)) {
    throw new AppError({ code: 'UNAUTHORIZED', statusCode: 401, message: '缺少用户身份' });
  }
  const nicknameHeader = request.headers['x-user-nickname'];
  const avatarHeader = request.headers['x-user-avatar'];
  const nickname = typeof nicknameHeader === 'string' ? nicknameHeader : '玩家';
  const avatarUrl = typeof avatarHeader === 'string' ? avatarHeader : null;
  return {
    userId,
    nickname,
    avatarUrl,
  };
};
