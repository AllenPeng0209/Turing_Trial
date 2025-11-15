import type { AiDecisionRequest, AiDecisionResponse, AiDialogueRequest, AiDialogueResponse } from '@turing_trial/common';

export interface AiProvider {
  generateDialogue(request: AiDialogueRequest): Promise<AiDialogueResponse>;
  makeDecision(request: AiDecisionRequest): Promise<AiDecisionResponse>;
}
