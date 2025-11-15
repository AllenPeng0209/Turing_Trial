import type { Logger } from '../logging';
import { RedisConnectionManager } from '../db/redis';
import type { EventEnvelope, EventTopic } from './event-types';

export class EventPublisher {
  private readonly publisher;
  private readonly logger: Logger;

  constructor(manager: RedisConnectionManager) {
    this.publisher = manager.getClient();
    this.logger = manager.getLogger();
  }

  async publish<TType extends string, TPayload>(topic: EventTopic, event: EventEnvelope<TType, TPayload>) {
    await this.publisher.publish(topic, JSON.stringify(event));
    this.logger.debug({ topic, type: event.type }, 'event published');
  }
}
