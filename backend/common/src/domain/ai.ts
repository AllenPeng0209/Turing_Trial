import type { GamePhase } from './game';

export type AiRole = 'host' | 'ai_player';

export interface AiDialogueRequest {
  roomId: string;
  gameId: string;
  role: AiRole;
  phase: GamePhase;
  round: number;
  seat: number;
  persona: string;
  history: Array<{ speaker: string; content: string }>;
  summary: string;
}

export interface AiDialogueResponse {
  text: string;
  latencyMs: number;
  finishReason: 'stop' | 'length' | 'timeout';
}

export interface AiDecisionRequest {
  roomId: string;
  gameId: string;
  role: string;
  candidates: Array<{ playerId: string; displayName: string; suspicion: number }>;
  context: string;
}

export interface AiDecisionResponse {
  targetPlayerId: string | null;
  confidence: number;
  rationale: string;
}
