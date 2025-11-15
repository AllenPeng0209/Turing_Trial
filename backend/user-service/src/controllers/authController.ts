import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import type { AuthService } from '../services/authService';

const guestLoginSchema = z.object({
  device_id: z.string().min(6),
  platform: z.enum(['ios', 'android']).or(z.literal('other')).default('other'),
  app_version: z.string().optional(),
  nickname: z.string().max(30).optional(),
  avatar_url: z.string().url().optional(),
});

export const registerAuthRoutes = (app: FastifyInstance, authService: AuthService) => {
  app.post('/v1/auth/guest', async (request, reply) => {
    const body = guestLoginSchema.parse(request.body);
    const result = await authService.guestLogin({
      deviceId: body.device_id,
      platform: body.platform,
      nickname: body.nickname,
      avatarUrl: body.avatar_url,
    });

    return reply.send({
      user_id: result.user.id,
      nickname: result.user.nickname,
      avatar_url: result.user.avatarUrl ?? null,
      access_token: result.accessToken,
      expires_in: result.expiresIn,
    });
  });
};
