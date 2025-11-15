import { httpRequest } from '@core/api/httpClient';
import { RoomDto, RoomPlayerDto, StartGameResponse } from '@core/api/types';

export type CreateRoomPayload = {
  maxPlayers: number;
  allowAiFill: boolean;
  voiceEnabled: boolean;
  isPrivate: boolean;
  mode?: string;
};

export function createRoom(token: string, payload: CreateRoomPayload) {
  return httpRequest<RoomDto>('/v1/rooms', {
    method: 'POST',
    token,
    body: {
      mode: payload.mode ?? 'turing_kill',
      max_players: payload.maxPlayers,
      allow_ai_fill: payload.allowAiFill,
      voice_enabled: payload.voiceEnabled,
      is_private: payload.isPrivate,
    },
  });
}

export function getRoom(token: string, roomId: string) {
  return httpRequest<RoomDto>(`/v1/rooms/${roomId}`, {
    token,
  });
}

export function joinRoom(token: string, roomId: string) {
  return httpRequest<RoomDto>(`/v1/rooms/${roomId}/join`, {
    method: 'POST',
    token,
  });
}

export function startRoomGame(token: string, roomId: string) {
  return httpRequest<StartGameResponse>(`/v1/rooms/${roomId}/start`, {
    method: 'POST',
    token,
  });
}

type UpdateRoomSettingsPayload = {
  maxPlayers?: number;
  allowAiFill?: boolean;
  voiceEnabled?: boolean;
};

export function updateRoomSettings(
  token: string,
  roomId: string,
  payload: UpdateRoomSettingsPayload,
) {
  return httpRequest<RoomDto>(`/v1/rooms/${roomId}/settings`, {
    method: 'POST',
    token,
    body: {
      max_players: payload.maxPlayers,
      allow_ai_fill: payload.allowAiFill,
      voice_enabled: payload.voiceEnabled,
    },
  });
}

export function leaveRoom(token: string, roomId: string) {
  return httpRequest<void>(`/v1/rooms/${roomId}/leave`, {
    method: 'POST',
    token,
  });
}

export function mapRoomPlayers(
  players: RoomPlayerDto[],
  maxPlayers: number,
) {
  const seats = Array.from({ length: maxPlayers }).map((_, index) => {
    const player = players[index];
    return {
      id: player?.user_id ?? `seat-${index + 1}`,
      label: `${index + 1}`,
      occupant: player
        ? {
            id: player.user_id,
            nickname: player.nickname,
            isAI: player.is_ai,
          }
        : null,
      ready: player?.ready ?? false,
    };
  });
  return seats;
}
