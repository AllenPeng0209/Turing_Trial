import type { AiDecisionRequest, AiDecisionResponse, AiDialogueRequest, AiDialogueResponse } from '@turing_trial/common';
import type { AiProvider } from '../providers/aiProvider';
import { ConversationRepository } from '../repositories/conversationRepository';

export class OrchestratorService {
  constructor(private readonly provider: AiProvider, private readonly repository: ConversationRepository) { }

  async createDialogue(request: AiDialogueRequest): Promise<AiDialogueResponse> {
    const response = await this.provider.generateDialogue(request);
    await this.repository.logDialogue(request, response);
    return response;
  }

  async createDecision(request: AiDecisionRequest): Promise<AiDecisionResponse> {
    const response = await this.provider.makeDecision(request);
    await this.repository.logDecision(request, response);
    return response;
  }
}
