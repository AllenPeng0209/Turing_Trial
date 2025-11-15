import { AppError } from '@turing_trial/common';
import { request } from 'undici';

export interface StartGamePlayerInput {
  user_id: string | null;
  display_name: string;
  is_ai: boolean;
  seat: number;
}

export interface StartGameRequest {
  room_id: string;
  mode: string;
  players: StartGamePlayerInput[];
}

export class GameServiceClient {
  constructor(private readonly baseUrl: string) { }

  async startGame(payload: StartGameRequest) {
    const response = await request(`${this.baseUrl}/v1/games`, {
      method: 'POST',
      body: JSON.stringify(payload),
      headers: { 'content-type': 'application/json' },
    });

    const bodyText = await response.body.text();

    if (response.statusCode >= 400) {
      throw new AppError({
        message: 'Failed to start game',
        code: 'SERVICE_UNAVAILABLE',
        statusCode: response.statusCode,
        details: { body: bodyText },
      });
    }

    return bodyText ? JSON.parse(bodyText) : null;
  }
}
