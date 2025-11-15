import { Pool, PoolClient, PoolConfig, QueryResult } from 'pg';
import type { Logger } from '../logging';

export interface PostgresClientOptions {
  connectionString: string;
  logger: Logger;
  poolConfig?: Partial<PoolConfig>;
}

export class PostgresClient {
  private readonly pool: Pool;
  private readonly logger: Logger;

  constructor(options: PostgresClientOptions) {
    this.logger = options.logger;
    this.pool = new Pool({
      connectionString: options.connectionString,
      max: options.poolConfig?.max ?? 10,
      idleTimeoutMillis: options.poolConfig?.idleTimeoutMillis ?? 30_000,
    });
  }

  async query<T = unknown>(text: string, params?: unknown[]): Promise<QueryResult<T>> {
    this.logger.debug({ text }, 'postgres query');
    return this.pool.query<T>(text, params);
  }

  async transaction<T>(handler: (client: PoolClient) => Promise<T>): Promise<T> {
    const client = await this.pool.connect();
    try {
      await client.query('BEGIN');
      const result = await handler(client);
      await client.query('COMMIT');
      return result;
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  }

  getPool() {
    return this.pool;
  }

  async close() {
    await this.pool.end();
  }
}
