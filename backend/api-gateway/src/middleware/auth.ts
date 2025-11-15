import type { FastifyReply, FastifyRequest } from 'fastify';
import { AppError, JwtService } from '@turing_trial/common';

export const createAuthHook = (jwt: JwtService) => async (request: FastifyRequest, reply: FastifyReply) => {
  const header = request.headers.authorization;
  if (!header) {
    throw new AppError({ code: 'UNAUTHORIZED', statusCode: 401, message: '缺少 Authorization 头' });
  }
  const [, token] = header.split(' ');
  if (!token) {
    throw new AppError({ code: 'UNAUTHORIZED', statusCode: 401, message: 'Token 无效' });
  }
  const payload = jwt.verify(token);
  request.user = payload;
};
