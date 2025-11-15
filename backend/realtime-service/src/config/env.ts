import { buildConfigLoader } from '@turing_trial/common';
import { z } from 'zod';

const extraSchema = {
  REDIS_URL: z.string().min(1, 'REDIS_URL is required'),
  JWT_SECRET: z.string().min(32, 'JWT_SECRET is required'),
};

export const loadConfig = buildConfigLoader(extraSchema);
export type RealtimeConfig = ReturnType<typeof loadConfig>;
