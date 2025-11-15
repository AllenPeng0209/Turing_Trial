export type ErrorCode =
  | 'VALIDATION_ERROR'
  | 'NOT_FOUND'
  | 'UNAUTHORIZED'
  | 'FORBIDDEN'
  | 'CONFLICT'
  | 'RESOURCE_EXHAUSTED'
  | 'SERVICE_UNAVAILABLE'
  | 'INTERNAL_ERROR';

export interface AppErrorOptions {
  message: string;
  code?: ErrorCode;
  statusCode?: number;
  details?: Record<string, unknown>;
  cause?: Error;
}

export class AppError extends Error {
  public readonly statusCode: number;
  public readonly code: ErrorCode;
  public readonly details?: Record<string, unknown>;

  constructor(options: AppErrorOptions) {
    super(options.message);
    this.name = 'AppError';
    this.code = options.code ?? 'INTERNAL_ERROR';
    this.statusCode = options.statusCode ?? 500;
    this.details = options.details;
    if (options.cause) {
      this.cause = options.cause;
    }
    Error.captureStackTrace?.(this, AppError);
  }
}

export const notFound = (message: string, details?: Record<string, unknown>) =>
  new AppError({
    message,
    code: 'NOT_FOUND',
    statusCode: 404,
    details,
  });

export const badRequest = (message: string, details?: Record<string, unknown>) =>
  new AppError({
    message,
    code: 'VALIDATION_ERROR',
    statusCode: 400,
    details,
  });

export const conflict = (message: string, details?: Record<string, unknown>) =>
  new AppError({
    message,
    code: 'CONFLICT',
    statusCode: 409,
    details,
  });

export const unauthorized = (message: string) =>
  new AppError({
    message,
    code: 'UNAUTHORIZED',
    statusCode: 401,
  });

export const forbidden = (message: string) =>
  new AppError({
    message,
    code: 'FORBIDDEN',
    statusCode: 403,
  });
