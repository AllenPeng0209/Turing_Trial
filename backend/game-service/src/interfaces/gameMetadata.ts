export interface GameMetadata {
  pendingNightKill?: string;
  pendingProtection?: string;
  pendingPoison?: string;
  medic: {
    healAvailable: boolean;
    poisonAvailable: boolean;
  };
  detector: {
    inspectedPlayers: string[];
  };
  stats: {
    eliminations: Array<{ playerId: string; round: number; reason: string }>;
  };
}

export const createDefaultMetadata = (): GameMetadata => ({
  medic: {
    healAvailable: true,
    poisonAvailable: true,
  },
  detector: {
    inspectedPlayers: [],
  },
  stats: {
    eliminations: [],
  },
});
