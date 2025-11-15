import type { AiDecisionRequest, AiDialogueRequest } from '@turing_trial/common';
import { request } from 'undici';

export class AiClient {
  constructor(private readonly baseUrl: string) { }

  async generateDialogue(payload: AiDialogueRequest) {
    const response = await request(`${this.baseUrl}/v1/ai/dialogue`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const body = await response.body.text();
    if (response.statusCode >= 400) {
      throw new Error(`AI dialogue request failed: ${body}`);
    }
    return body ? JSON.parse(body) : null;
  }

  async makeDecision(payload: AiDecisionRequest) {
    const response = await request(`${this.baseUrl}/v1/ai/decision`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const body = await response.body.text();
    if (response.statusCode >= 400) {
      throw new Error(`AI decision request failed: ${body}`);
    }
    return body ? JSON.parse(body) : null;
  }
}
