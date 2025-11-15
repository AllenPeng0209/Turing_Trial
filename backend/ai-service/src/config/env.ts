import { buildConfigLoader } from '@turing_trial/common';
import { z } from 'zod';

const extraSchema = {
  OPENAI_API_KEY: z.string().optional(),
  OPENAI_MODEL: z.string().default('gpt-4o-mini'),
  MONGODB_URL: z.string().optional(),
  MONGODB_DB: z.string().default('turing_trial'),
};

export const loadConfig = buildConfigLoader(extraSchema);
export type AiServiceConfig = ReturnType<typeof loadConfig>;
