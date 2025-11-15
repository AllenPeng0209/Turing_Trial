import { request } from 'undici';

interface RequestOptions {
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  path: string;
  body?: unknown;
  headers?: Record<string, string>;
}

export class BaseServiceClient {
  constructor(private readonly baseUrl: string) {}

  async send<T>(options: RequestOptions): Promise<T> {
    const response = await request(`${this.baseUrl}${options.path}`, {
      method: options.method ?? 'GET',
      headers: {
        'content-type': 'application/json',
        ...options.headers,
      },
      body: options.body ? JSON.stringify(options.body) : undefined,
    });

    const text = await response.body.text();
    if (response.statusCode >= 400) {
      throw new Error(text || 'Remote service error');
    }

    return text ? (JSON.parse(text) as T) : (undefined as T);
  }
}
