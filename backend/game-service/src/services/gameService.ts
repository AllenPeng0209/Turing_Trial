import {
  AppError,
  EVENT_TOPICS,
  EventPublisher,
  GameState,
  GamePhase,
  GamePlayerState,
  ROLE_TO_FACTION,
  suggestRoleComposition,
  shuffle,
  nowIso,
} from '@turing_trial/common';
import type { Logger } from '@turing_trial/common';
import { GameRepository } from '../repositories/gameRepository';
import { GameStateStore } from './gameStateStore';
import { AiClient } from './aiClient';
import type { GameServiceConfig } from '../config/env';
import { createDefaultMetadata, type GameMetadata } from '../interfaces/gameMetadata';
import type { SkillCommand } from '../interfaces/actions';

interface StartGamePlayerInput {
  user_id: string | null;
  display_name: string;
  is_ai: boolean;
  seat: number;
}

interface StartGamePayload {
  room_id: string;
  mode: string;
  players: StartGamePlayerInput[];
}

export class GameService {
  constructor(
    private readonly repository: GameRepository,
    private readonly store: GameStateStore,
    private readonly publisher: EventPublisher,
    private readonly aiClient: AiClient,
    private readonly config: GameServiceConfig,
    private readonly logger: Logger,
  ) { }

  async startGame(payload: StartGamePayload): Promise<GameState> {
    if (payload.players.length < 4) {
      throw new AppError({ code: 'VALIDATION_ERROR', statusCode: 400, message: '至少需要 4 名玩家' });
    }

    const assignedPlayers = this.assignRoles(payload.players);
    const { gameId, players } = await this.repository.createGame({
      roomId: payload.room_id,
      mode: payload.mode,
      players: assignedPlayers,
    });

    const state: GameState = {
      id: gameId,
      roomId: payload.room_id,
      mode: payload.mode as GameState['mode'],
      phase: 'night',
      round: 1,
      status: 'running',
      players: players.map((player) => ({
        seat: player.seat,
        playerId: player.id,
        userId: player.user_id ?? undefined,
        displayName: player.display_name,
        isAi: player.is_ai,
        role: player.role as GamePlayerState['role'],
        faction: player.faction as GamePlayerState['faction'],
        alive: true,
      })),
      metadata: createDefaultMetadata(),
    };

    await this.persistState(state, 'GAME_STARTED');
    await this.announcePhase(state);
    return state;
  }

  async getState(gameId: string): Promise<GameState> {
    const cached = await this.store.get(gameId);
    if (cached) return cached;

    const game = await this.repository.getGame(gameId);
    if (!game) {
      throw new AppError({ code: 'NOT_FOUND', statusCode: 404, message: '对局不存在' });
    }
    const players = await this.repository.getPlayers(gameId);
    return {
      id: game.id,
      roomId: game.room_id,
      mode: game.mode as GameState['mode'],
      phase: game.status === 'ended' ? 'ended' : 'day',
      round: 0,
      status: game.status as GameState['status'],
      players: players.map((player) => ({
        seat: player.seat,
        playerId: player.id,
        userId: player.user_id ?? undefined,
        displayName: player.display_name,
        isAi: player.is_ai,
        role: player.role as GamePlayerState['role'],
        faction: player.faction as GamePlayerState['faction'],
        alive: player.alive,
      })),
    };
  }

  async advancePhase(gameId: string, requestedBy?: string) {
    const state = await this.loadActiveState(gameId);
    let ended = false;
    switch (state.phase) {
      case 'night':
        ended = await this.resolveNight(state);
        if (!ended) {
          state.phase = 'day';
        }
        break;
      case 'day':
        await this.startVoting(state);
        break;
      case 'voting':
        ended = await this.resolveVoting(state);
        break;
      default:
        throw new AppError({ code: 'CONFLICT', statusCode: 409, message: '当前阶段不支持手动推进' });
    }
    this.logger.info({ phase: state.phase, gameId }, 'phase advanced');
    if (ended) {
      return state;
    }
    await this.persistState(state, 'GAME_STATE_UPDATED');
    await this.announcePhase(state);
    return state;
  }

  async submitVote(gameId: string, userId: string, targetPlayerId: string) {
    const state = await this.loadActiveState(gameId);
    if (state.phase !== 'voting' || !state.voteState) {
      throw new AppError({ code: 'CONFLICT', statusCode: 409, message: '当前阶段无法投票' });
    }
    const voter = this.findPlayerByUser(state, userId);
    if (!voter.alive) {
      throw new AppError({ code: 'FORBIDDEN', statusCode: 403, message: '已出局玩家无法投票' });
    }
    const target = state.players.find((player) => player.playerId === targetPlayerId);
    if (!target || !target.alive) {
      throw new AppError({ code: 'VALIDATION_ERROR', statusCode: 400, message: '目标不可投票' });
    }

    state.voteState.votes[voter.playerId] = target.playerId;
    const aliveCount = state.players.filter((player) => player.alive).length;
    if (Object.keys(state.voteState.votes).length >= aliveCount) {
      const ended = await this.resolveVoting(state);
      if (!ended) {
        await this.persistState(state, 'GAME_STATE_UPDATED');
      }
    } else {
      await this.persistState(state, 'GAME_STATE_UPDATED');
    }

    return state;
  }

  async useSkill(gameId: string, userId: string, command: SkillCommand) {
    const state = await this.loadActiveState(gameId);
    if (state.phase !== 'night') {
      throw new AppError({ code: 'CONFLICT', statusCode: 409, message: '仅夜晚可使用技能' });
    }
    const player = this.findPlayerByUser(state, userId);
    if (!player.alive) {
      throw new AppError({ code: 'FORBIDDEN', statusCode: 403, message: '已出局的玩家无法使用技能' });
    }

    const metadata = (state.metadata ?? createDefaultMetadata()) as GameMetadata;
    switch (command.skill_type) {
      case 'detect':
        this.ensureRole(player, 'AIDetector');
        this.handleDetect(metadata, command.target_player_id, state);
        break;
      case 'protect':
        this.ensureRole(player, 'SystemMedic');
        this.handleProtect(metadata, command.target_player_id, state);
        break;
      case 'poison':
        this.ensureRole(player, 'SystemMedic');
        this.handlePoison(metadata, command.target_player_id, state);
        break;
      case 'impostor_kill':
        this.ensureRole(player, 'ImpostorAI');
        this.handleImpostorKill(metadata, command.target_player_id, state);
        break;
      default:
        throw new AppError({ code: 'VALIDATION_ERROR', statusCode: 400, message: '未知技能类型' });
    }
    state.metadata = metadata;
    await this.persistState(state, 'GAME_STATE_UPDATED');
    return state;
  }

  private assignRoles(players: StartGamePlayerInput[]) {
    const roles = suggestRoleComposition(players.length);
    const shuffled = shuffle(players);
    return shuffled.map((player, index) => ({
      userId: player.user_id,
      displayName: player.display_name,
      isAi: player.is_ai,
      seat: player.seat,
      role: roles[index],
      faction: ROLE_TO_FACTION[roles[index]],
    }));
  }

  private async persistState(state: GameState, eventType: 'GAME_STARTED' | 'GAME_STATE_UPDATED') {
    await this.store.save(state);
    await this.publisher.publish(EVENT_TOPICS.games, {
      type: eventType,
      payload: state,
      roomId: state.roomId,
      gameId: state.id,
      timestamp: nowIso(),
    });
  }

  private async loadActiveState(gameId: string) {
    const state = await this.store.get(gameId);
    if (!state) {
      throw new AppError({ code: 'NOT_FOUND', statusCode: 404, message: '对局未处于运行状态' });
    }
    return state;
  }

  private findPlayerByUser(state: GameState, userId: string): GamePlayerState {
    const player = state.players.find((p) => p.userId === userId);
    if (!player) {
      throw new AppError({ code: 'FORBIDDEN', statusCode: 403, message: '玩家不在此对局中' });
    }
    return player;
  }

  private ensureRole(player: GamePlayerState, role: GamePlayerState['role']) {
    if (player.role !== role) {
      throw new AppError({ code: 'FORBIDDEN', statusCode: 403, message: '无法使用该技能' });
    }
  }

  private handleDetect(metadata: GameMetadata, targetId: string | undefined, state: GameState) {
    if (!targetId) {
      throw new AppError({ code: 'VALIDATION_ERROR', statusCode: 400, message: '需要指定检测目标' });
    }
    const target = state.players.find((player) => player.playerId === targetId);
    if (!target) throw new AppError({ code: 'NOT_FOUND', statusCode: 404, message: '目标不存在' });
    metadata.detector.inspectedPlayers.push(target.playerId);
    this.logger.info({ target: target.displayName, faction: target.faction }, 'detector result recorded');
  }

  private handleProtect(metadata: GameMetadata, targetId: string | undefined, state: GameState) {
    if (!metadata.medic.healAvailable) {
      throw new AppError({ code: 'CONFLICT', statusCode: 409, message: '解救技能已用完' });
    }
    if (!targetId) throw new AppError({ code: 'VALIDATION_ERROR', statusCode: 400, message: '需要指定保护目标' });
    const target = state.players.find((player) => player.playerId === targetId && player.alive);
    if (!target) throw new AppError({ code: 'NOT_FOUND', statusCode: 404, message: '目标不存在或已出局' });
    metadata.pendingProtection = target.playerId;
    metadata.medic.healAvailable = false;
  }

  private handlePoison(metadata: GameMetadata, targetId: string | undefined, state: GameState) {
    if (!metadata.medic.poisonAvailable) {
      throw new AppError({ code: 'CONFLICT', statusCode: 409, message: '毒药已使用' });
    }
    if (!targetId) throw new AppError({ code: 'VALIDATION_ERROR', statusCode: 400, message: '需要指定目标' });
    const target = state.players.find((player) => player.playerId === targetId && player.alive);
    if (!target) throw new AppError({ code: 'NOT_FOUND', statusCode: 404, message: '目标不可行' });
    metadata.pendingPoison = target.playerId;
    metadata.medic.poisonAvailable = false;
  }

  private handleImpostorKill(metadata: GameMetadata, targetId: string | undefined, state: GameState) {
    if (!targetId) throw new AppError({ code: 'VALIDATION_ERROR', statusCode: 400, message: '需要指定击杀目标' });
    const target = state.players.find((player) => player.playerId === targetId && player.alive && player.faction === 'human');
    if (!target) throw new AppError({ code: 'NOT_FOUND', statusCode: 404, message: '目标不可行' });
    metadata.pendingNightKill = target.playerId;
  }

  private async resolveNight(state: GameState): Promise<boolean> {
    const metadata = (state.metadata ?? createDefaultMetadata()) as GameMetadata;
    const killedPlayers: GamePlayerState[] = [];

    if (metadata.pendingNightKill) {
      const target = state.players.find((player) => player.playerId === metadata.pendingNightKill && player.alive);
      if (target && target.playerId !== metadata.pendingProtection) {
        target.alive = false;
        killedPlayers.push(target);
        metadata.stats.eliminations.push({ playerId: target.playerId, round: state.round, reason: 'night_attack' });
      }
    }

    if (metadata.pendingPoison) {
      const target = state.players.find((player) => player.playerId === metadata.pendingPoison && player.alive);
      if (target) {
        target.alive = false;
        killedPlayers.push(target);
        metadata.stats.eliminations.push({ playerId: target.playerId, round: state.round, reason: 'poison' });
      }
    }

    metadata.pendingNightKill = undefined;
    metadata.pendingProtection = undefined;
    metadata.pendingPoison = undefined;
    state.metadata = metadata;

    if (killedPlayers.length) {
      for (const player of killedPlayers) {
        await this.publisher.publish(EVENT_TOPICS.games, {
          type: 'PLAYER_STATUS_CHANGED',
          payload: { gameId: state.id, playerId: player.playerId, alive: player.alive },
          roomId: state.roomId,
          gameId: state.id,
          timestamp: nowIso(),
        });
      }
    }

    const winner = this.detectWinner(state);
    if (winner) {
      await this.finishGame(state, winner);
      return true;
    }

    return false;
  }

  private async startVoting(state: GameState) {
    state.phase = 'voting';
    state.voteState = { phase: 'voting', votes: {} };
    for (const player of state.players.filter((candidate) => candidate.alive && candidate.isAi)) {
      const target = await this.autoVoteForAi(state, player);
      if (target) {
        state.voteState!.votes[player.playerId] = target.playerId;
      }
    }
  }

  private pickVoteTarget(state: GameState, voter: GamePlayerState) {
    const opponents = state.players.filter((player) => player.alive && player.playerId !== voter.playerId);
    if (!opponents.length) return null;
    return opponents[Math.floor(Math.random() * opponents.length)];
  }

  private async autoVoteForAi(state: GameState, voter: GamePlayerState) {
    try {
      const decision = await this.aiClient.makeDecision({
        roomId: state.roomId,
        gameId: state.id,
        role: voter.role,
        context: `Round ${state.round} voting`,
        candidates: state.players
          .filter((player) => player.alive && player.playerId !== voter.playerId)
          .map((player) => ({
            playerId: player.playerId,
            displayName: player.displayName,
            suspicion: player.faction === voter.faction ? 0.1 : 0.7,
          })),
      });
      if (decision?.targetPlayerId) {
        const target = state.players.find((player) => player.playerId === decision.targetPlayerId && player.alive);
        if (target) return target;
      }
    } catch (error) {
      this.logger.warn({ err: error }, 'auto vote fallback in ai decision');
    }
    return this.pickVoteTarget(state, voter);
  }

  private async resolveVoting(state: GameState): Promise<boolean> {
    if (!state.voteState) {
      throw new AppError({ code: 'CONFLICT', statusCode: 409, message: '当前没有投票状态' });
    }
    const tally: Record<string, number> = {};
    Object.values(state.voteState.votes).forEach((targetId) => {
      tally[targetId] = (tally[targetId] ?? 0) + 1;
    });
    const [topCandidate, votes] = Object.entries(tally).sort((a, b) => b[1] - a[1])[0] ?? [];

    if (topCandidate) {
      const target = state.players.find((player) => player.playerId === topCandidate);
      if (target) {
        target.alive = false;
        await this.publisher.publish(EVENT_TOPICS.games, {
          type: 'PLAYER_STATUS_CHANGED',
          payload: { gameId: state.id, playerId: target.playerId, alive: target.alive },
          roomId: state.roomId,
          gameId: state.id,
          timestamp: nowIso(),
        });
      }
    }

    const winner = this.detectWinner(state);
    if (winner) {
      await this.finishGame(state, winner);
      return true;
    }

    state.phase = 'night';
    state.round += 1;
    state.voteState = undefined;
    return false;
  }

  private detectWinner(state: GameState): 'human' | 'ai' | null {
    const aliveHumans = state.players.filter((player) => player.alive && player.faction === 'human').length;
    const aliveAi = state.players.filter((player) => player.alive && player.faction === 'ai').length;
    if (aliveAi === 0) return 'human';
    if (aliveAi >= aliveHumans) return 'ai';
    return null;
  }

  private async finishGame(state: GameState, winningFaction: 'human' | 'ai') {
    state.phase = 'ended';
    state.status = 'ended';
    await this.repository.completeGame(state.id, {
      winningFaction,
      rounds: state.round,
      timestamp: nowIso(),
    });
    await this.store.remove(state.id);
    await this.publisher.publish(EVENT_TOPICS.games, {
      type: 'GAME_ENDED',
      payload: { gameId: state.id, result: { winningFaction, rounds: state.round } },
      roomId: state.roomId,
      gameId: state.id,
      timestamp: nowIso(),
    });
  }

  private async announcePhase(state: GameState) {
    try {
      const summary = `回合 ${state.round}，阶段 ${state.phase}`;
      await this.aiClient.generateDialogue({
        roomId: state.roomId,
        gameId: state.id,
        role: 'host',
        phase: state.phase,
        round: state.round,
        seat: 0,
        persona: 'calm-host',
        history: [],
        summary,
      });
    } catch (error) {
      this.logger.warn({ err: error }, 'failed to announce phase via AI');
    }
  }
}
