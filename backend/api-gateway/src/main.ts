import Fastify from 'fastify';
import fastifyCors from '@fastify/cors';
import fastifyHelmet from '@fastify/helmet';
import fastifySensible from '@fastify/sensible';
import { AppError, JwtService, createLogger } from '@turing_trial/common';
import { loadConfig } from './config/env';
import { BaseServiceClient } from './clients';
import type { GatewayClients } from './clients';
import { registerAuthRoutes } from './routes/authRoutes';
import { registerRoomRoutes } from './routes/roomRoutes';
import { registerGameRoutes } from './routes/gameRoutes';
import { registerChatRoutes } from './routes/chatRoutes';
import { createAuthHook } from './middleware/auth';

const bootstrap = async () => {
  const config = loadConfig();
  const logger = createLogger({ name: config.SERVICE_NAME, level: config.LOG_LEVEL });
  const jwt = new JwtService(config.JWT_SECRET);

  const clients: GatewayClients = {
    user: new BaseServiceClient(config.USER_SERVICE_URL),
    room: new BaseServiceClient(config.ROOM_SERVICE_URL),
    game: new BaseServiceClient(config.GAME_SERVICE_URL),
    chat: new BaseServiceClient(config.CHAT_SERVICE_URL),
  };

  const app = Fastify({ logger: false, disableRequestLogging: true });
  app.register(fastifyCors, { origin: true });
  app.register(fastifyHelmet);
  app.register(fastifySensible);

  registerAuthRoutes(app, clients);

  app.register(async (protectedRoutes) => {
    protectedRoutes.addHook('onRequest', createAuthHook(jwt));
    registerRoomRoutes(protectedRoutes, clients);
    registerGameRoutes(protectedRoutes, clients);
    registerChatRoutes(protectedRoutes, clients);
  });

  app.get('/health', async () => ({ status: 'ok', service: config.SERVICE_NAME }));

  app.setErrorHandler((error, request, reply) => {
    if (error instanceof AppError) {
      logger.warn({ err: error, url: request.url }, 'gateway handled error');
      return reply.status(error.statusCode).send({ code: error.code, message: error.message, details: error.details });
    }
    logger.error({ err: error, url: request.url }, 'gateway unhandled error');
    return reply.status(500).send({ code: 'INTERNAL_ERROR', message: 'Internal server error' });
  });

  const signals: NodeJS.Signals[] = ['SIGINT', 'SIGTERM'];
  signals.forEach((signal) => {
    process.on(signal, async () => {
      logger.info({ signal }, 'shutting down api-gateway');
      await app.close();
      process.exit(0);
    });
  });

  await app.listen({ port: config.SERVICE_PORT, host: config.SERVICE_HOST });
  logger.info({ port: config.SERVICE_PORT }, 'api-gateway ready');
};

bootstrap().catch((error) => {
  // eslint-disable-next-line no-console
  console.error('failed to bootstrap api-gateway', error);
  process.exit(1);
});
