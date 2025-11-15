export type GameMode = 'turing_kill';
export type GamePhase = 'lobby' | 'night' | 'day' | 'voting' | 'ended';
export type GameStatus = 'running' | 'ended' | 'aborted';
export type Faction = 'human' | 'ai';

export type PlayerRole =
  | 'HumanCitizen'
  | 'AIDetector'
  | 'SystemMedic'
  | 'SecurityHunter'
  | 'ImpostorAI';

export const ROLE_TO_FACTION: Record<PlayerRole, Faction> = {
  HumanCitizen: 'human',
  AIDetector: 'human',
  SystemMedic: 'human',
  SecurityHunter: 'human',
  ImpostorAI: 'ai',
};

const PRESET_ROLE_MAP: Record<number, PlayerRole[]> = {
  4: ['AIDetector', 'HumanCitizen', 'HumanCitizen', 'ImpostorAI'],
  5: ['AIDetector', 'HumanCitizen', 'HumanCitizen', 'SecurityHunter', 'ImpostorAI'],
  6: ['AIDetector', 'SystemMedic', 'HumanCitizen', 'HumanCitizen', 'ImpostorAI', 'ImpostorAI'],
  7: [
    'AIDetector',
    'SystemMedic',
    'SecurityHunter',
    'HumanCitizen',
    'HumanCitizen',
    'ImpostorAI',
    'ImpostorAI',
  ],
  8: [
    'AIDetector',
    'SystemMedic',
    'SecurityHunter',
    'HumanCitizen',
    'HumanCitizen',
    'HumanCitizen',
    'ImpostorAI',
    'ImpostorAI',
  ],
};

export const suggestRoleComposition = (playerCount: number): PlayerRole[] => {
  if (PRESET_ROLE_MAP[playerCount]) {
    return PRESET_ROLE_MAP[playerCount];
  }

  if (playerCount < 4) {
    throw new Error('player count must be at least 4');
  }

  const base = ['AIDetector', 'HumanCitizen', 'HumanCitizen', 'ImpostorAI'] as PlayerRole[];
  const extras = playerCount - 4;
  const pool: PlayerRole[] = ['SystemMedic', 'SecurityHunter', 'HumanCitizen', 'ImpostorAI'];

  for (let i = 0; i < extras; i += 1) {
    base.push(pool[i % pool.length]);
  }

  return base.slice(0, playerCount);
};

export interface GamePlayerState {
  seat: number;
  playerId: string; // record id (game_players)
  userId?: string;
  displayName: string;
  isAi: boolean;
  role: PlayerRole;
  faction: Faction;
  alive: boolean;
  lastActionAt?: string;
}

export interface PhaseTimer {
  expiresAt: string;
  durationSeconds: number;
}

export interface VoteState {
  phase: 'day' | 'voting';
  votes: Record<string, string>; // voter -> target playerId
  locked?: boolean;
}

export interface GameState {
  id: string;
  roomId: string;
  mode: GameMode;
  phase: GamePhase;
  round: number;
  status: GameStatus;
  timer?: PhaseTimer;
  players: GamePlayerState[];
  voteState?: VoteState;
  metadata?: Record<string, unknown>;
}

export interface GameResult {
  winningFaction: Faction;
  rounds: number;
  eliminatedPlayers: Array<{
    playerId: string;
    role: PlayerRole;
    round: number;
    reason: string;
  }>;
}
