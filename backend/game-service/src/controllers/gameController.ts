import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import type { GameService } from '../services/gameService';
import { resolveUserId } from '../utils/context';
import type { GameState } from '@turing_trial/common';

const playerInputSchema = z.object({
  user_id: z.string().uuid().nullable(),
  display_name: z.string().min(1),
  is_ai: z.boolean(),
  seat: z.number().int().min(1),
});

const startGameSchema = z.object({
  room_id: z.string().uuid(),
  mode: z.enum(['turing_kill']),
  players: z.array(playerInputSchema).min(4),
});

const voteSchema = z.object({ target_player_id: z.string().uuid() });
const skillSchema = z.object({
  skill_type: z.enum(['detect', 'protect', 'poison', 'impostor_kill']),
  target_player_id: z.string().uuid().optional(),
});

export const registerGameRoutes = (app: FastifyInstance, service: GameService) => {
  app.post('/v1/games', async (request, reply) => {
    const payload = startGameSchema.parse(request.body);
    const state = await service.startGame(payload);
    return reply.status(201).send(serializeState(state));
  });

  app.get('/v1/games/:gameId/state', async (request, reply) => {
    const { gameId } = request.params as { gameId: string };
    const state = await service.getState(gameId);
    return reply.send(serializeState(state));
  });

  app.post('/v1/games/:gameId/advance', async (request, reply) => {
    const { gameId } = request.params as { gameId: string };
    const state = await service.advancePhase(gameId);
    return reply.send(serializeState(state));
  });

  app.post('/v1/games/:gameId/actions/vote', async (request, reply) => {
    const { gameId } = request.params as { gameId: string };
    const body = voteSchema.parse(request.body);
    const userId = resolveUserId(request);
    const state = await service.submitVote(gameId, userId, body.target_player_id);
    return reply.send(serializeState(state));
  });

  app.post('/v1/games/:gameId/actions/skill', async (request, reply) => {
    const { gameId } = request.params as { gameId: string };
    const body = skillSchema.parse(request.body);
    const userId = resolveUserId(request);
    const state = await service.useSkill(gameId, userId, body);
    return reply.send(serializeState(state));
  });
};

const serializeState = (state: GameState) => ({
  game_id: state.id,
  room_id: state.roomId,
  mode: state.mode,
  phase: state.phase,
  round: state.round,
  status: state.status,
  players: state.players.map((player) => ({
    player_id: player.playerId,
    user_id: player.userId ?? null,
    display_name: player.displayName,
    is_ai: player.isAi,
    role: state.phase === 'ended' ? player.role : undefined,
    faction: state.phase === 'ended' ? player.faction : undefined,
    alive: player.alive,
    seat: player.seat,
  })),
  vote_state: state.voteState ?? null,
});
