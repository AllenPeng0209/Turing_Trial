import Fastify from 'fastify';
import fastifyCors from '@fastify/cors';
import { Server } from 'socket.io';
import { EVENT_TOPICS, JwtService, RedisConnectionManager, createLogger } from '@turing_trial/common';
import type { EventEnvelope } from '@turing_trial/common';
import { loadConfig } from './config/env';

const bootstrap = async () => {
  const config = loadConfig();
  const logger = createLogger({ name: config.SERVICE_NAME, level: config.LOG_LEVEL });

  const app = Fastify({ logger: false });
  app.register(fastifyCors, { origin: true });

  const io = new Server(app.server, {
    cors: {
      origin: '*',
      methods: ['GET', 'POST'],
    },
  });

  const jwt = new JwtService(config.JWT_SECRET);
  const redis = new RedisConnectionManager(config.REDIS_URL, logger);
  await redis.connect();
  const subscriber = redis.createSubscriber();

  io.use((socket, next) => {
    const token = socket.handshake.auth?.token || socket.handshake.query.token;
    if (!token || typeof token !== 'string') {
      return next(new Error('UNAUTHORIZED'));
    }
    try {
      const payload = jwt.verify(token);
      socket.data.userId = payload.userId;
      return next();
    } catch (error) {
      return next(new Error('UNAUTHORIZED'));
    }
  });

  io.on('connection', (socket) => {
    logger.info({ userId: socket.data.userId }, 'socket connected');
    socket.on('subscribe', (payload: { roomId?: string; gameId?: string }) => {
      if (payload?.roomId) {
        socket.join(`room:${payload.roomId}`);
      }
      if (payload?.gameId) {
        socket.join(`game:${payload.gameId}`);
      }
    });

    socket.on('unsubscribe', (payload: { roomId?: string; gameId?: string }) => {
      if (payload?.roomId) {
        socket.leave(`room:${payload.roomId}`);
      }
      if (payload?.gameId) {
        socket.leave(`game:${payload.gameId}`);
      }
    });

    socket.on('disconnect', () => {
      logger.info({ userId: socket.data.userId }, 'socket disconnected');
    });
  });

  await subscriber.subscribe(EVENT_TOPICS.rooms, EVENT_TOPICS.games, EVENT_TOPICS.chat);
  subscriber.on('message', (channel, message) => {
    try {
      const event = JSON.parse(message) as EventEnvelope;
      switch (channel) {
        case EVENT_TOPICS.rooms:
          if (event.roomId) {
            io.to(`room:${event.roomId}`).emit(event.type, event.payload);
          }
          break;
        case EVENT_TOPICS.games:
          if (event.gameId) {
            io.to(`game:${event.gameId}`).emit(event.type, event.payload);
          }
          break;
        case EVENT_TOPICS.chat:
          if (event.roomId) {
            io.to(`room:${event.roomId}`).emit(event.type, event.payload);
          }
          break;
        default:
          logger.warn({ channel }, 'unhandled channel');
      }
    } catch (error) {
      logger.error({ err: error }, 'failed to broadcast realtime event');
    }
  });

  const signals: NodeJS.Signals[] = ['SIGINT', 'SIGTERM'];
  signals.forEach((signal) => {
    process.on(signal, async () => {
      logger.info({ signal }, 'shutting down realtime-service');
      await io.close();
      await app.close();
      await redis.close();
      process.exit(0);
    });
  });

  app.get('/health', async () => {
    await redis.getClient().ping();
    return { status: 'ok', service: config.SERVICE_NAME };
  });

  await app.listen({ port: config.SERVICE_PORT, host: config.SERVICE_HOST });
  logger.info({ port: config.SERVICE_PORT }, 'realtime-service ready');
};

bootstrap().catch((error) => {
  // eslint-disable-next-line no-console
  console.error('failed to bootstrap realtime-service', error);
  process.exit(1);
});
