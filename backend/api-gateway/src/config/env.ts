import { buildConfigLoader } from '@turing_trial/common';
import { z } from 'zod';

const extraSchema = {
  USER_SERVICE_URL: z.string().url(),
  ROOM_SERVICE_URL: z.string().url(),
  GAME_SERVICE_URL: z.string().url(),
  CHAT_SERVICE_URL: z.string().url(),
  AI_SERVICE_URL: z.string().url().optional(),
  JWT_SECRET: z.string().min(32),
};

export const loadConfig = buildConfigLoader(extraSchema);
export type GatewayConfig = ReturnType<typeof loadConfig>;
