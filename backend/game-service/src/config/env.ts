import { buildConfigLoader } from '@turing_trial/common';
import { z } from 'zod';

const extraSchema = {
  POSTGRES_URL: z.string().min(1, 'POSTGRES_URL is required'),
  REDIS_URL: z.string().min(1, 'REDIS_URL is required'),
  AI_SERVICE_URL: z.string().url(),
  STATE_TTL_SECONDS: z.coerce.number().min(300).default(3600),
};

export const loadConfig = buildConfigLoader(extraSchema);
export type GameServiceConfig = ReturnType<typeof loadConfig>;
