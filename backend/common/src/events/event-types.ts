import type { ChatMessage } from '../domain/chat';
import type { GameResult, GameState } from '../domain/game';
import type { RoomSnapshot } from '../domain/rooms';

export type RoomEventType = 'ROOM_CREATED' | 'ROOM_UPDATED' | 'ROOM_CLOSED';
export type GameEventType =
  | 'GAME_STARTED'
  | 'GAME_STATE_UPDATED'
  | 'PLAYER_STATUS_CHANGED'
  | 'GAME_ENDED';
export type ChatEventType = 'CHAT_MESSAGE_CREATED' | 'SYSTEM_MESSAGE';

export type EventTopic = 'rooms.events' | 'games.events' | 'chat.events' | 'system.events';

export interface EventEnvelope<TType extends string = string, TPayload = unknown> {
  type: TType;
  payload: TPayload;
  roomId?: string;
  gameId?: string;
  timestamp: string;
}

export type RoomEventPayloadMap = {
  ROOM_CREATED: RoomSnapshot;
  ROOM_UPDATED: RoomSnapshot;
  ROOM_CLOSED: { roomId: string };
};

export type GameEventPayloadMap = {
  GAME_STARTED: GameState;
  GAME_STATE_UPDATED: GameState;
  PLAYER_STATUS_CHANGED: { gameId: string; playerId: string; alive: boolean };
  GAME_ENDED: { gameId: string; result: GameResult };
};

export type ChatEventPayloadMap = {
  CHAT_MESSAGE_CREATED: ChatMessage;
  SYSTEM_MESSAGE: { roomId: string; content: string };
};

export type SystemEventPayloadMap = {
  HEALTH_CHECK: { service: string; status: 'ok' | 'degraded' };
};

export const EVENT_TOPICS: Record<'rooms' | 'games' | 'chat' | 'system', EventTopic> = {
  rooms: 'rooms.events',
  games: 'games.events',
  chat: 'chat.events',
  system: 'system.events',
};
