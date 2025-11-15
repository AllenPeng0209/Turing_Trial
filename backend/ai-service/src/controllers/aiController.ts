import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import type { OrchestratorService } from '../services/orchestratorService';

const dialogueSchema = z.object({
  roomId: z.string(),
  gameId: z.string(),
  role: z.enum(['host', 'ai_player']),
  phase: z.enum(['lobby', 'night', 'day', 'voting', 'ended']),
  round: z.number().int().min(0),
  seat: z.number().int().min(0),
  persona: z.string().default('neutral'),
  history: z
    .array(
      z.object({
        speaker: z.string(),
        content: z.string(),
      }),
    )
    .default([]),
  summary: z.string().max(500),
});

const decisionSchema = z.object({
  roomId: z.string(),
  gameId: z.string(),
  role: z.string(),
  context: z.string(),
  candidates: z
    .array(
      z.object({
        playerId: z.string(),
        displayName: z.string(),
        suspicion: z.number().optional(),
      }),
    )
    .default([]),
});

export const registerAiRoutes = (app: FastifyInstance, service: OrchestratorService) => {
  app.post('/v1/ai/dialogue', async (request, reply) => {
    const payload = dialogueSchema.parse(request.body);
    const response = await service.createDialogue(payload);
    return reply.send(response);
  });

  app.post('/v1/ai/decision', async (request, reply) => {
    const payload = decisionSchema.parse(request.body);
    const response = await service.createDecision(payload);
    return reply.send(response);
  });
};
