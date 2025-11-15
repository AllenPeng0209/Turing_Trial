import Fastify from 'fastify';
import fastifyCors from '@fastify/cors';
import fastifyHelmet from '@fastify/helmet';
import fastifySensible from '@fastify/sensible';
import { AppError, EventPublisher, PostgresClient, RedisConnectionManager, createLogger } from '@turing_trial/common';
import { loadConfig } from './config/env';
import { RoomRepository } from './repositories/roomRepository';
import { RoomCache } from './services/roomCache';
import { GameServiceClient } from './services/gameClient';
import { RoomService } from './services/roomService';
import { registerRoomRoutes } from './controllers/roomController';

const bootstrap = async () => {
  const config = loadConfig();
  const logger = createLogger({ name: config.SERVICE_NAME, level: config.LOG_LEVEL });

  const app = Fastify({ logger: false, disableRequestLogging: true });
  app.register(fastifyCors, { origin: true });
  app.register(fastifyHelmet);
  app.register(fastifySensible);

  const db = new PostgresClient({ connectionString: config.POSTGRES_URL, logger });
  const redis = new RedisConnectionManager(config.REDIS_URL, logger);
  await redis.connect();

  const publisher = new EventPublisher(redis);
  const cache = new RoomCache(redis);
  const gameClient = new GameServiceClient(config.GAME_SERVICE_URL);
  const repository = new RoomRepository(db);
  const roomService = new RoomService(repository, cache, publisher, gameClient, config, logger);

  registerRoomRoutes(app, roomService);

  app.get('/health', async () => {
    await Promise.all([db.query('SELECT 1'), redis.getClient().ping()]);
    return { status: 'ok', service: config.SERVICE_NAME };
  });

  app.setErrorHandler((error, request, reply) => {
    if (error instanceof AppError) {
      logger.warn({ err: error, url: request.url }, 'room-service handled error');
      return reply.status(error.statusCode).send({
        code: error.code,
        message: error.message,
        details: error.details,
      });
    }
    logger.error({ err: error, url: request.url }, 'room-service unhandled error');
    return reply.status(500).send({ code: 'INTERNAL_ERROR', message: 'Internal server error' });
  });

  const signals: NodeJS.Signals[] = ['SIGINT', 'SIGTERM'];
  signals.forEach((signal) => {
    process.on(signal, async () => {
      logger.info({ signal }, 'shutting down room-service');
      await app.close();
      await db.close();
      await redis.close();
      process.exit(0);
    });
  });

  await app.listen({ port: config.SERVICE_PORT, host: config.SERVICE_HOST });
  logger.info({ port: config.SERVICE_PORT }, 'room-service ready');
};

bootstrap().catch((error) => {
  // eslint-disable-next-line no-console
  console.error('failed to bootstrap room-service', error);
  process.exit(1);
});
