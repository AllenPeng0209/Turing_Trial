export type SkillType = 'detect' | 'protect' | 'poison' | 'impostor_kill';

export interface SkillCommand {
  skill_type: SkillType;
  target_player_id?: string;
}
