import { buildConfigLoader } from '@turing_trial/common';
import { z } from 'zod';

const extraSchema = {
  POSTGRES_URL: z.string().min(1, 'POSTGRES_URL is required'),
  REDIS_URL: z.string().min(1, 'REDIS_URL is required'),
  GAME_SERVICE_URL: z.string().url(),
  MIN_REAL_PLAYERS: z.coerce.number().min(2).default(2),
  MAX_AI_PLAYERS: z.coerce.number().min(0).max(6).default(4),
};

export const loadConfig = buildConfigLoader(extraSchema);
export type RoomServiceConfig = ReturnType<typeof loadConfig>;
