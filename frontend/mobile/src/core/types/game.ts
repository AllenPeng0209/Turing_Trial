export type RoleAlignment = 'human' | 'ai';

export type SeatOccupant = {
  id: string;
  nickname: string;
  isAI: boolean;
};

export type RoomSeat = {
  id: string;
  label: string;
  occupant: SeatOccupant | null;
  ready: boolean;
};

export type RoomState = {
  id: string;
  code: string;
  mode: string;
  ownerId: string;
  status: 'waiting' | 'playing';
  settings: {
    maxPlayers: number;
    allowAiFill: boolean;
    voiceEnabled: boolean;
  };
  seats: RoomSeat[];
};

export type GamePhase = 'night' | 'discussion' | 'voting';

export type TimelineStatus = 'done' | 'active' | 'upcoming';

export type PhaseTimelineItem = {
  key: GamePhase;
  label: string;
  status: TimelineStatus;
};

export type PlayerState = {
  id: string;
  nickname: string;
  isAI: boolean;
  alive: boolean;
  seat: number;
  role: string;
  alignment: RoleAlignment;
};

export type HostLogEntry = {
  id: string;
  text: string;
};

export type ChatMessage = {
  id: string;
  from: string;
  channel: 'day' | 'night';
  text: string;
  timestamp: string;
};

export type GameState = {
  id: string;
  roomId: string;
  phase: GamePhase;
  round: number;
  countdown: number;
  players: PlayerState[];
  timeline: PhaseTimelineItem[];
  hostLog: HostLogEntry[];
  chat: ChatMessage[];
  actions: {
    canSpeak: boolean;
    canVote: boolean;
    canUseSkill: boolean;
  };
};

export type GameResultPlayer = {
  id: string;
  nickname: string;
  role: string;
  alignment: RoleAlignment;
  survived: boolean;
  isAI: boolean;
};

export type GameResult = {
  title: string;
  subtitle: string;
  winningAlignment: RoleAlignment;
  rounds: number;
  highlights: string[];
  mvpId: string;
  players: GameResultPlayer[];
};
