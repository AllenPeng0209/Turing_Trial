import { env } from '@core/config/env';

type RequestOptions = {
  method?: string;
  token?: string | null;
  body?: unknown;
  headers?: Record<string, string>;
  signal?: AbortSignal;
};

export async function httpRequest<T>(
  path: string,
  { method = 'GET', token, body, headers = {}, signal }: RequestOptions = {},
): Promise<T> {
  const url = path.startsWith('http') ? path : `${env.apiBaseUrl}${path}`;
  const finalHeaders: Record<string, string> = {
    Accept: 'application/json',
    ...headers,
  };

  let payload: BodyInit | undefined;
  if (body !== undefined) {
    payload = JSON.stringify(body);
    finalHeaders['Content-Type'] = 'application/json';
  }

  if (token) {
    finalHeaders.Authorization = `Bearer ${token}`;
  }

  const response = await fetch(url, {
    method,
    headers: finalHeaders,
    body: payload,
    signal,
  });

  const text = await response.text();
  let json: any;
  if (text) {
    try {
      json = JSON.parse(text);
    } catch {
      throw new Error(`无法解析服务器响应：${text}`);
    }
  }

  if (!response.ok) {
    const message =
      (json && json.message) ||
      (typeof json === 'string' ? json : '') ||
      response.statusText ||
      '服务器返回错误';
    throw new Error(message);
  }

  return json as T;
}
