export type ChatChannel = 'room' | 'faction' | 'system';

export interface ChatMessage {
  id: string;
  roomId: string;
  gameId?: string | null;
  senderId?: string | null;
  senderName: string;
  isAi: boolean;
  channel: ChatChannel;
  content: string;
  createdAt: string;
}
