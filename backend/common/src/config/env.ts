import dotenv from 'dotenv';
import { z } from 'zod';

dotenv.config();

export const baseEnvSchema = z.object({
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  SERVICE_NAME: z.string().min(1).default('service'),
  SERVICE_HOST: z.string().default('0.0.0.0'),
  SERVICE_PORT: z.coerce.number().default(4000),
  LOG_LEVEL: z.enum(['fatal', 'error', 'warn', 'info', 'debug', 'trace']).default('info'),
  POSTGRES_URL: z.string().url().or(z.string().startsWith('postgres')).optional(),
  REDIS_URL: z.string().url().or(z.string().startsWith('redis')).optional(),
  MONGODB_URL: z.string().url().or(z.string().startsWith('mongodb')).optional(),
  JWT_SECRET: z.string().min(32).optional(),
});

export type BaseEnvConfig = z.infer<typeof baseEnvSchema>;

export const buildConfigLoader = <T extends z.ZodRawShape>(shape?: T) => {
  const schema = shape ? baseEnvSchema.merge(z.object(shape)) : baseEnvSchema;
  return () => schema.parse(process.env);
};
