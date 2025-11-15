import { MongoConnection } from '@turing_trial/common';
import type { AiDecisionRequest, AiDecisionResponse, AiDialogueRequest, AiDialogueResponse } from '@turing_trial/common';

export class ConversationRepository {
  constructor(private readonly mongo?: MongoConnection) { }

  async logDialogue(request: AiDialogueRequest, response: AiDialogueResponse) {
    if (!this.mongo) return;
    await this.mongo.collection('ai_conversations').insertOne({
      type: 'dialogue',
      request,
      response,
      created_at: new Date(),
    });
  }

  async logDecision(request: AiDecisionRequest, response: AiDecisionResponse) {
    if (!this.mongo) return;
    await this.mongo.collection('ai_conversations').insertOne({
      type: 'decision',
      request,
      response,
      created_at: new Date(),
    });
  }
}
