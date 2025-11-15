import jwt from 'jsonwebtoken';
import type { AccessTokenPayload } from '../domain/users';
import { AppError } from '../errors';

export class JwtService {
  private readonly secret: string;

  constructor(secret: string) {
    if (!secret || secret.length < 32) {
      throw new Error('JWT secret must be at least 32 characters');
    }
    this.secret = secret;
  }

  sign(payload: Omit<AccessTokenPayload, 'iat' | 'exp'>, options?: jwt.SignOptions) {
    return jwt.sign(payload, this.secret, {
      expiresIn: '1h',
      ...options,
    });
  }

  verify(token: string): AccessTokenPayload {
    try {
      return jwt.verify(token, this.secret) as AccessTokenPayload;
    } catch (error) {
      throw new AppError({
        message: 'Invalid token',
        code: 'UNAUTHORIZED',
        statusCode: 401,
        cause: error instanceof Error ? error : undefined,
      });
    }
  }
}
