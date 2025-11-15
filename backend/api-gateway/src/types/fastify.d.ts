import type { AccessTokenPayload } from '@turing_trial/common';

declare module 'fastify' {
  interface FastifyRequest {
    user?: AccessTokenPayload;
  }
}
