import { nowIso, type AiDecisionRequest, type AiDecisionResponse, type AiDialogueRequest, type AiDialogueResponse } from '@turing_trial/common';
import type { AiProvider } from './aiProvider';

const fallbackPhrases = [
  '我刚刚梳理了一下所有线索，直觉告诉我我们要谨慎发言。',
  'AI 的行为越来越诡异了，我们需要团结一致。',
  '别急着下结论，让我再分析一下今晚发生了什么。',
];

export class TemplateProvider implements AiProvider {
  async generateDialogue(request: AiDialogueRequest): Promise<AiDialogueResponse> {
    const text = fallbackPhrases[Math.floor(Math.random() * fallbackPhrases.length)];
    return {
      text,
      latencyMs: 20,
      finishReason: 'stop',
    };
  }

  async makeDecision(request: AiDecisionRequest): Promise<AiDecisionResponse> {
    const target = request.candidates.sort((a, b) => b.suspicion - a.suspicion)[0]?.playerId ?? null;
    return {
      targetPlayerId: target,
      confidence: Math.random(),
      rationale: '基于当前简化规则自动选择的目标',
    };
  }
}
