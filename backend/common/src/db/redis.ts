import Redis, { RedisOptions } from 'ioredis';
import type { Logger } from '../logging';

export class RedisConnectionManager {
  private readonly logger: Logger;
  private readonly client: Redis;

  constructor(url: string, logger: Logger, options?: RedisOptions) {
    this.logger = logger;
    this.client = new Redis(url, {
      lazyConnect: true,
      maxRetriesPerRequest: null,
      enableReadyCheck: false,
      ...options,
    });
    this.client.on('error', (err) => this.logger.error({ err }, 'redis error'));
    this.client.on('connect', () => this.logger.info('redis connected'));
  }

  async connect() {
    if (!this.client.status || this.client.status === 'end') {
      await this.client.connect();
    }
  }

  getClient() {
    return this.client;
  }

  createSubscriber() {
    return this.client.duplicate();
  }

  getLogger() {
    return this.logger;
  }

  async close() {
    await this.client.quit();
  }
}

export class RedisPubSub {
  private readonly publisher: Redis;
  private readonly logger: Logger;

  constructor(manager: RedisConnectionManager) {
    this.publisher = manager.getClient();
    this.logger = manager.getLogger();
  }

  async publish(channel: string, payload: unknown) {
    await this.publisher.publish(
      channel,
      JSON.stringify({
        payload,
        timestamp: new Date().toISOString(),
      }),
    );
    this.logger.debug({ channel }, 'redis publish');
  }

  async subscribe(channel: string, handler: (payload: unknown) => void) {
    const subscriber = this.publisher.duplicate();
    await subscriber.subscribe(channel);
    subscriber.on('message', (receivedChannel, message) => {
      if (receivedChannel !== channel) return;
      try {
        const parsed = JSON.parse(message);
        handler(parsed.payload);
      } catch (error) {
        this.logger.error({ error }, 'failed to parse redis message');
      }
    });
  }
}
