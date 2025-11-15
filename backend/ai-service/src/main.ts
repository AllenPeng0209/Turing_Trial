import Fastify from 'fastify';
import fastifyCors from '@fastify/cors';
import fastifyHelmet from '@fastify/helmet';
import fastifySensible from '@fastify/sensible';
import { AppError, MongoConnection, createLogger } from '@turing_trial/common';
import { loadConfig } from './config/env';
import { registerAiRoutes } from './controllers/aiController';
import { OrchestratorService } from './services/orchestratorService';
import { ConversationRepository } from './repositories/conversationRepository';
import { OpenAiProvider } from './providers/openAiProvider';
import { TemplateProvider } from './providers/templateProvider';

const bootstrap = async () => {
  const config = loadConfig();
  const logger = createLogger({ name: config.SERVICE_NAME, level: config.LOG_LEVEL });

  const app = Fastify({ logger: false, disableRequestLogging: true });
  app.register(fastifyCors, { origin: true });
  app.register(fastifyHelmet);
  app.register(fastifySensible);

  let mongoConnection: MongoConnection | undefined;
  if (config.MONGODB_URL) {
    mongoConnection = new MongoConnection(config.MONGODB_URL, config.MONGODB_DB, logger);
    await mongoConnection.connect();
  }

  const conversationRepository = new ConversationRepository(mongoConnection);
  const provider = config.OPENAI_API_KEY
    ? new OpenAiProvider(config.OPENAI_API_KEY, config.OPENAI_MODEL)
    : new TemplateProvider();
  const service = new OrchestratorService(provider, conversationRepository);

  registerAiRoutes(app, service);

  app.get('/health', async () => {
    if (mongoConnection) {
      await mongoConnection.collection('ai_conversations').estimatedDocumentCount({});
    }
    return { status: 'ok', service: config.SERVICE_NAME };
  });

  app.setErrorHandler((error, request, reply) => {
    if (error instanceof AppError) {
      logger.warn({ err: error, url: request.url }, 'ai-service handled error');
      return reply.status(error.statusCode).send({
        code: error.code,
        message: error.message,
        details: error.details,
      });
    }
    logger.error({ err: error, url: request.url }, 'ai-service unhandled error');
    return reply.status(500).send({ code: 'INTERNAL_ERROR', message: 'Internal server error' });
  });

  const signals: NodeJS.Signals[] = ['SIGINT', 'SIGTERM'];
  signals.forEach((signal) => {
    process.on(signal, async () => {
      logger.info({ signal }, 'shutting down ai-service');
      await app.close();
      if (mongoConnection) {
        await mongoConnection.close();
      }
      process.exit(0);
    });
  });

  await app.listen({ port: config.SERVICE_PORT, host: config.SERVICE_HOST });
  logger.info({ port: config.SERVICE_PORT }, 'ai-service ready');
};

bootstrap().catch((error) => {
  // eslint-disable-next-line no-console
  console.error('failed to bootstrap ai-service', error);
  process.exit(1);
});
