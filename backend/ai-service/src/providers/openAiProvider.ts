import type { AiDecisionRequest, AiDecisionResponse, AiDialogueRequest, AiDialogueResponse } from '@turing_trial/common';
import OpenAI from 'openai';
import type { AiProvider } from './aiProvider';

export class OpenAiProvider implements AiProvider {
  private readonly client: OpenAI;
  private readonly model: string;

  constructor(apiKey: string, model: string) {
    this.client = new OpenAI({ apiKey });
    this.model = model;
  }

  async generateDialogue(request: AiDialogueRequest): Promise<AiDialogueResponse> {
    const prompt = this.buildDialoguePrompt(request);
    const started = Date.now();
    const response = await this.client.responses.create({
      model: this.model,
      input: prompt,
      temperature: 0.85,
    });
    const text = this.extractText(response) ?? '我还在整理线索，请给我几秒钟。';
    return {
      text,
      latencyMs: Date.now() - started,
      finishReason: 'stop',
    };
  }

  async makeDecision(request: AiDecisionRequest): Promise<AiDecisionResponse> {
    const prompt = this.buildDecisionPrompt(request);
    const response = await this.client.responses.create({
      model: this.model,
      input: prompt,
      temperature: 0.5,
    });
    const text = this.extractText(response) ?? '{}';
    const parsed = this.safeJson(text);
    return {
      targetPlayerId: parsed.target_player_id ?? null,
      confidence: parsed.confidence ?? 0.5,
      rationale: parsed.reason ?? '未提供理由',
    };
  }

  private buildDialoguePrompt(request: AiDialogueRequest) {
    return `你正在主持一场名为「图灵杀」的推理游戏。身份：${request.role}。当前阶段：${request.phase}，轮次：${request.round}。请根据以下摘要发表一句 30-80 字的中文发言：${request.summary}`;
  }

  private buildDecisionPrompt(request: AiDecisionRequest) {
    const candidates = request.candidates
      .map((candidate) => `${candidate.playerId}: ${candidate.displayName} (嫌疑: ${candidate.suspicion ?? 0})`)
      .join('\n');
    return `请根据以下候选人列表选择一名玩家作为行动目标，并输出 JSON:{"target_player_id":"id","confidence":0.8,"reason":"简短原因"}。候选人：\n${candidates}`;
  }

  private extractText(response: any): string | null {
    const outputText = response.output_text;
    if (Array.isArray(outputText) && outputText.length) {
      return outputText.join('\n');
    }
    const first = response.output?.[0]?.content?.[0];
    if (first?.type === 'output_text' && typeof first.text === 'string') {
      return first.text;
    }
    return null;
  }

  private safeJson(text: string) {
    try {
      return JSON.parse(text);
    } catch (error) {
      return {};
    }
  }
}
