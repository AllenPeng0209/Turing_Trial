import Fastify from 'fastify';
import fastifyCors from '@fastify/cors';
import fastifyHelmet from '@fastify/helmet';
import fastifySensible from '@fastify/sensible';
import { AppError, JwtService, PostgresClient, createLogger } from '@turing_trial/common';
import { loadConfig } from './config/env';
import { UserRepository } from './repositories/userRepository';
import { AuthService } from './services/authService';
import { registerAuthRoutes } from './controllers/authController';
import { registerUserRoutes } from './controllers/userController';

const bootstrap = async () => {
  const config = loadConfig();
  const logger = createLogger({ name: config.SERVICE_NAME, level: config.LOG_LEVEL });

  const app = Fastify({
    logger: false,
    disableRequestLogging: true,
  });

  app.register(fastifyCors, { origin: true });
  app.register(fastifyHelmet);
  app.register(fastifySensible);

  const db = new PostgresClient({
    connectionString: config.POSTGRES_URL,
    logger,
  });
  const jwt = new JwtService(config.JWT_SECRET);
  const userRepository = new UserRepository(db);
  const authService = new AuthService(userRepository, jwt);

  registerAuthRoutes(app, authService);
  registerUserRoutes(app, userRepository);

  app.get('/health', async () => {
    await db.query('SELECT 1');
    return { status: 'ok', service: config.SERVICE_NAME };
  });

  app.setErrorHandler((error, request, reply) => {
    if (error instanceof AppError) {
      logger.warn({ err: error, url: request.url }, 'handled app error');
      return reply.status(error.statusCode).send({
        code: error.code,
        message: error.message,
        details: error.details,
      });
    }

    logger.error({ err: error, url: request.url }, 'unhandled error');
    return reply.status(500).send({ code: 'INTERNAL_ERROR', message: 'Internal server error' });
  });

  const signals: NodeJS.Signals[] = ['SIGINT', 'SIGTERM'];
  signals.forEach((signal) => {
    process.on(signal, async () => {
      logger.info({ signal }, 'shutting down user-service');
      await app.close();
      await db.close();
      process.exit(0);
    });
  });

  await app.listen({ port: config.SERVICE_PORT, host: config.SERVICE_HOST });
  logger.info({ port: config.SERVICE_PORT }, 'user-service ready');
};

bootstrap().catch((error) => {
  // eslint-disable-next-line no-console
  console.error('failed to bootstrap user-service', error);
  process.exit(1);
});
