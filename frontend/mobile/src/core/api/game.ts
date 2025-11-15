import { httpRequest } from '@core/api/httpClient';
import { GameStateDto } from '@core/api/types';

export function getGameState(token: string, gameId: string) {
  return httpRequest<GameStateDto>(`/v1/games/${gameId}/state`, {
    token,
  });
}

export function sendChatMessage(
  token: string,
  gameId: string,
  payload: { text: string; channel: 'day' | 'night' },
) {
  return httpRequest<void>(`/v1/games/${gameId}/chat`, {
    method: 'POST',
    token,
    body: payload,
  });
}

export function advancePhase(token: string, gameId: string) {
  return httpRequest<void>(`/v1/games/${gameId}/actions/advance`, {
    method: 'POST',
    token,
  });
}
