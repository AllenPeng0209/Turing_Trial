import { buildConfigLoader } from '@turing_trial/common';
import { z } from 'zod';

const extraSchema = {
  POSTGRES_URL: z.string().min(1, 'POSTGRES_URL is required'),
  JWT_SECRET: z.string().min(32, 'JWT_SECRET must be at least 32 characters'),
  SERVICE_PORT: z.coerce.number().default(4001),
};

export const loadConfig = buildConfigLoader(extraSchema);
export type UserServiceConfig = ReturnType<typeof loadConfig>;
