import Fastify from 'fastify';
import fastifyCors from '@fastify/cors';
import fastifyHelmet from '@fastify/helmet';
import fastifySensible from '@fastify/sensible';
import { AppError, EventPublisher, PostgresClient, RedisConnectionManager, createLogger } from '@turing_trial/common';
import { loadConfig } from './config/env';
import { GameRepository } from './repositories/gameRepository';
import { GameStateStore } from './services/gameStateStore';
import { AiClient } from './services/aiClient';
import { GameService } from './services/gameService';
import { registerGameRoutes } from './controllers/gameController';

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

  const repository = new GameRepository(db);
  const store = new GameStateStore(redis, config.STATE_TTL_SECONDS);
  const publisher = new EventPublisher(redis);
  const aiClient = new AiClient(config.AI_SERVICE_URL);
  const service = new GameService(repository, store, publisher, aiClient, config, logger);

  registerGameRoutes(app, service);

  app.get('/health', async () => {
    await Promise.all([db.query('SELECT 1'), redis.getClient().ping()]);
    return { status: 'ok', service: config.SERVICE_NAME };
  });

  app.setErrorHandler((error, request, reply) => {
    if (error instanceof AppError) {
      logger.warn({ err: error, url: request.url }, 'game-service handled error');
      return reply.status(error.statusCode).send({
        code: error.code,
        message: error.message,
        details: error.details,
      });
    }
    logger.error({ err: error, url: request.url }, 'game-service unhandled error');
    return reply.status(500).send({ code: 'INTERNAL_ERROR', message: 'Internal server error' });
  });

  const signals: NodeJS.Signals[] = ['SIGINT', 'SIGTERM'];
  signals.forEach((signal) => {
    process.on(signal, async () => {
      logger.info({ signal }, 'shutting down game-service');
      await app.close();
      await db.close();
      await redis.close();
      process.exit(0);
    });
  });

  await app.listen({ port: config.SERVICE_PORT, host: config.SERVICE_HOST });
  logger.info({ port: config.SERVICE_PORT }, 'game-service ready');
};

bootstrap().catch((error) => {
  // eslint-disable-next-line no-console
  console.error('failed to bootstrap game-service', error);
  process.exit(1);
});
