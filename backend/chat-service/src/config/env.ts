import { buildConfigLoader } from '@turing_trial/common';
import { z } from 'zod';

const extraSchema = {
  POSTGRES_URL: z.string().min(1, 'POSTGRES_URL is required'),
  REDIS_URL: z.string().min(1, 'REDIS_URL is required'),
};

export const loadConfig = buildConfigLoader(extraSchema);
export type ChatServiceConfig = ReturnType<typeof loadConfig>;
