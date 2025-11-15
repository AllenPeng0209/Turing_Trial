import { Collection, Db, MongoClient } from 'mongodb';
import type { Logger } from '../logging';

export class MongoConnection {
  private readonly client: MongoClient;
  private readonly logger: Logger;
  private readonly dbName: string;
  private db?: Db;

  constructor(uri: string, dbName: string, logger: Logger) {
    this.client = new MongoClient(uri, { maxPoolSize: 10 });
    this.logger = logger;
    this.dbName = dbName;
  }

  async connect() {
    if (!this.db) {
      await this.client.connect();
      this.db = this.client.db(this.dbName);
      this.logger.info({ dbName: this.dbName }, 'connected to mongodb');
    }
  }

  collection<TSchema extends Record<string, unknown>>(name: string): Collection<TSchema> {
    if (!this.db) {
      throw new Error('MongoConnection not initialized');
    }
    return this.db.collection<TSchema>(name);
  }

  async close() {
    await this.client.close();
  }
}
