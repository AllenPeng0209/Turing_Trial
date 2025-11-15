import React, {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useRef,
  useState,
  ReactNode,
  useEffect,
} from 'react';
import { useAuth } from '@core/store/AuthContext';
import {
  createRoom,
  getRoom,
  startRoomGame,
  updateRoomSettings as updateRoomSettingsApi,
  leaveRoom as leaveRoomApi,
} from '@core/api/room';
import { getGameState, sendChatMessage, advancePhase } from '@core/api/game';
import {
  GamePhase,
  GameResult,
  GameState,
  PhaseTimelineItem,
  PlayerState,
  RoomSeat,
  RoomState,
} from '@core/types/game';
import { GameStateDto, RoomDto } from '@core/api/types';
import { RealtimeClient } from '@core/websocket/RealtimeClient';
import { ServerEvent } from '@core/websocket/types';
import { showToast } from '@core/utils/toast';

type ChatEventPayload = {
  message_id: string;
  room_id: string;
  game_id?: string | null;
  sender_id?: string | null;
  sender_name: string;
  is_ai: boolean;
  channel: 'room' | 'faction' | 'system';
  content: string;
  created_at: string;
};

type GameContextValue = {
  room: RoomState | null;
  roomLoading: boolean;
  roomError: string | null;
  game: GameState | null;
  gameLoading: boolean;
  gameError: string | null;
  result: GameResult | null;
  identityRevealed: boolean;
  currentPlayer: PlayerState | undefined;
  createQuickRoom: () => Promise<void>;
  refreshRoom: () => Promise<void>;
  startMatch: () => Promise<void>;
  refreshGame: () => Promise<void>;
  pushChatMessage: (text: string) => Promise<void>;
  advanceGamePhase: () => Promise<void>;
  markIdentityRevealed: () => void;
  resetSession: () => void;
  toggleReady: () => Promise<void>;
  updateRoomSettings: (
    settings: Partial<{
      maxPlayers: number;
      allowAiFill: boolean;
      voiceEnabled: boolean;
    }>,
  ) => Promise<void>;
  leaveRoom: () => Promise<void>;
};

const GameContext = createContext<GameContextValue | undefined>(undefined);

type Props = {
  children: ReactNode;
};

export function GameProvider({ children }: Props) {
  const { user, token } = useAuth();
  const realtimeRef = useRef<RealtimeClient | null>(null);
  const [room, setRoom] = useState<RoomState | null>(null);
  const [roomId, setRoomId] = useState<string | null>(null);
  const [gameId, setGameId] = useState<string | null>(null);
  const [roomLoading, setRoomLoading] = useState(false);
  const [roomError, setRoomError] = useState<string | null>(null);
  const [game, setGame] = useState<GameState | null>(null);
  const [gameLoading, setGameLoading] = useState(false);
  const [gameError, setGameError] = useState<string | null>(null);
  const [result, setResult] = useState<GameResult | null>(null);
  const [identityRevealed, setIdentityRevealed] = useState(false);
  const resetSession = useCallback(() => {
    setRoom(null);
    setRoomId(null);
    setGame(null);
    setGameId(null);
    setResult(null);
    setIdentityRevealed(false);
    setRoomError(null);
    setGameError(null);
  }, []);

  const ensureAuth = useCallback(() => {
    if (!token || !user) {
      throw new Error('请先完成游客登录');
    }
  }, [token, user]);

  const handleRoomSnapshot = useCallback((dto: RoomDto) => {
    setRoomId(dto.room_id);
    setRoom(mapRoomDto(dto));
  }, []);

  const handleGameSnapshot = useCallback((dto: GameStateDto) => {
    setGame(mapGameDto(dto));
    setGameId(dto.game_id);
  }, []);

  useEffect(() => {
    if (!realtimeRef.current) {
      realtimeRef.current = new RealtimeClient();
    }
    const client = realtimeRef.current;
    if (!token) {
      client.disconnect();
      return undefined;
    }
    client.connect(token);

    const roomUpdated = client.on('ROOM_UPDATED', event => {
      if (event.payload) {
        handleRoomSnapshot(event.payload as RoomDto);
      }
    });
    const roomClosed = client.on('ROOM_CLOSED', () => {
      showToast('房间已关闭');
      resetSession();
    });
    const gameStarted = client.on('GAME_STARTED', event => {
      if (event.payload) {
        handleGameSnapshot(event.payload as GameStateDto);
      }
    });
    const stateUpdated = client.on('STATE_UPDATED', event => {
      if (event.payload) {
        handleGameSnapshot(event.payload as GameStateDto);
      }
    });
    const gameEnded = client.on('GAME_ENDED', event => {
      if (event.payload) {
        const dto = event.payload as GameStateDto;
        handleGameSnapshot(dto);
        setResult(buildResultFromGame(dto));
      }
    });
    const chatMessage = client.on('CHAT_MESSAGE', event => {
      if (!event.payload) {
        return;
      }
      setGame(prev => {
        if (!prev) {
          return prev;
        }
        const message = event.payload as ChatEventPayload;
        return {
          ...prev,
          chat: [
            ...prev.chat,
            {
              id: message.message_id,
              from: message.sender_name,
              channel: message.channel === 'room' ? 'day' : 'night',
              text: message.content,
              timestamp: message.created_at,
            },
          ].slice(-30),
        };
      });
    });
    const connectionError = client.on('ERROR', event => {
      const msg =
        typeof event.payload === 'object' &&
        event.payload &&
        'message' in event.payload
          ? (event.payload as any).message
          : '实时连接异常';
      showToast(msg);
    });

    return () => {
      roomUpdated();
      roomClosed();
      gameStarted();
      stateUpdated();
      gameEnded();
      chatMessage();
      connectionError();
    };
  }, [handleGameSnapshot, handleRoomSnapshot, resetSession, token]);

  const createQuickRoom = useCallback(async () => {
    ensureAuth();
    setRoomLoading(true);
    setRoomError(null);
    try {
      const response = await createRoom(token!, {
        allowAiFill: true,
        voiceEnabled: false,
        maxPlayers: 6,
        isPrivate: false,
      });
      handleRoomSnapshot(response);
    } catch (err) {
      reportRoomError(err instanceof Error ? err.message : '创建房间失败');
    } finally {
      setRoomLoading(false);
    }
  }, [ensureAuth, handleRoomSnapshot, token]);

  const refreshRoom = useCallback(async () => {
    if (!roomId) {
      return;
    }
    ensureAuth();
    setRoomLoading(true);
    setRoomError(null);
    try {
      const response = await getRoom(token!, roomId);
      handleRoomSnapshot(response);
    } catch (err) {
      reportRoomError(err instanceof Error ? err.message : '刷新房间失败');
    } finally {
      setRoomLoading(false);
    }
  }, [ensureAuth, handleRoomSnapshot, roomId, token]);

  const loadGameState = useCallback(
    async (targetGameId: string) => {
      ensureAuth();
      setGameLoading(true);
      setGameError(null);
      try {
        const response = await getGameState(token!, targetGameId);
        handleGameSnapshot(response);
        setIdentityRevealed(false);
        if (response.phase === 'ended' && response.players.length) {
          setResult(buildResultFromGame(response));
        }
      } catch (err) {
        reportGameError(err instanceof Error ? err.message : '获取对局状态失败');
      } finally {
        setGameLoading(false);
      }
    },
    [ensureAuth, handleGameSnapshot, token],
  );

  const startMatch = useCallback(async () => {
    if (!roomId) {
      throw new Error('尚未创建房间');
    }
    ensureAuth();
    setGameLoading(true);
    setGameError(null);
    try {
      const startResponse = await startRoomGame(token!, roomId);
      await loadGameState(startResponse.game_id);
    } catch (err) {
      reportGameError(err instanceof Error ? err.message : '启动对局失败');
    } finally {
      setGameLoading(false);
    }
  }, [ensureAuth, loadGameState, roomId, token]);

  const refreshGame = useCallback(async () => {
    if (gameId) {
      await loadGameState(gameId);
    }
  }, [gameId, loadGameState]);

  const pushChatMessage = useCallback(
    async (text: string) => {
      if (!gameId || !text.trim()) {
        return;
      }
      const trimmed = text.trim();
      ensureAuth();
      const channel = game?.phase === 'night' ? 'night' : 'day';
      if (realtimeRef.current) {
        realtimeRef.current.send({
          type: 'CLIENT_CHAT',
          room_id: roomId,
          game_id: gameId,
          payload: { text: trimmed, channel },
        });
      } else {
        try {
          await sendChatMessage(token!, gameId, {
            text: trimmed,
            channel,
          });
        } catch (err) {
          reportGameError(err instanceof Error ? err.message : '发送消息失败');
        }
      }
    },
    [ensureAuth, game?.phase, gameId, roomId, token],
  );
  const toggleReady = useCallback(async () => {
    if (!roomId || !room || !user) {
      return;
    }
    const seat = room.seats.find(s => s.occupant?.id === user.id);
    const nextReady = seat ? !seat.ready : true;
    if (realtimeRef.current) {
      realtimeRef.current.send({
        type: 'CLIENT_READY',
        room_id: roomId,
        payload: { ready: nextReady },
      });
    }
  }, [room, roomId, user]);

  const updateRoomSettings = useCallback(
    async (settings: {
      maxPlayers?: number;
      allowAiFill?: boolean;
      voiceEnabled?: boolean;
    }) => {
      if (!roomId) {
        return;
      }
      ensureAuth();
      setRoomLoading(true);
      setRoomError(null);
      try {
        await updateRoomSettingsApi(token!, roomId, settings);
        await refreshRoom();
      } catch (err) {
        reportRoomError(err instanceof Error ? err.message : '更新房间设置失败');
      } finally {
        setRoomLoading(false);
      }
    },
    [ensureAuth, refreshRoom, roomId, token],
  );

  const leaveRoom = useCallback(async () => {
    if (!roomId) {
      return;
    }
    ensureAuth();
    try {
      if (realtimeRef.current) {
        realtimeRef.current.send({
          type: 'CLIENT_LEAVE',
          room_id: roomId,
        });
      }
      await leaveRoomApi(token!, roomId);
    } catch (err) {
      reportRoomError(err instanceof Error ? err.message : '离开房间失败');
    } finally {
      resetSession();
    }
  }, [ensureAuth, resetSession, roomId, token]);

  const advanceGamePhase = useCallback(async () => {
    if (!gameId) {
      return;
    }
    ensureAuth();
    try {
      await advancePhase(token!, gameId);
      await loadGameState(gameId);
    } catch (err) {
      reportGameError(err instanceof Error ? err.message : '推进阶段失败');
    }
  }, [ensureAuth, gameId, loadGameState, token]);

  const currentPlayer = useMemo(() => {
    if (!game || !user) {
      return undefined;
    }
    return game.players.find(p => p.id === user.id);
  }, [game, user]);

  const value = useMemo(
    () => ({
      room,
      roomLoading,
      roomError,
      game,
      gameLoading,
      gameError,
      result,
      identityRevealed,
      currentPlayer,
      createQuickRoom,
      refreshRoom,
      startMatch,
      refreshGame,
      pushChatMessage,
      advanceGamePhase,
      markIdentityRevealed: () => setIdentityRevealed(true),
      resetSession,
      toggleReady,
      updateRoomSettings,
      leaveRoom,
    }),
    [
      room,
      roomLoading,
      roomError,
      game,
      gameLoading,
      gameError,
      result,
      identityRevealed,
      currentPlayer,
      createQuickRoom,
      refreshRoom,
      startMatch,
      refreshGame,
      pushChatMessage,
      advanceGamePhase,
      resetSession,
      toggleReady,
      updateRoomSettings,
      leaveRoom,
    ],
  );

  return <GameContext.Provider value={value}>{children}</GameContext.Provider>;
}

export function useGameState() {
  const ctx = useContext(GameContext);
  if (!ctx) {
    throw new Error('useGameState must be used within GameProvider');
  }
  return ctx;
}

function mapRoomDto(dto: RoomDto): RoomState {
  const seats: RoomSeat[] = Array.from({ length: dto.max_players }).map(
    (_, index) => {
      const player = dto.players[index];
      return {
        id: player?.user_id ?? `seat-${index + 1}`,
        label: `${index + 1}`,
        occupant: player
          ? {
              id: player.user_id,
              nickname: player.nickname,
              isAI: player.is_ai,
            }
          : null,
        ready: player?.ready ?? false,
      };
    },
  );
  return {
    id: dto.room_id,
    code: dto.code || '',
    mode: dto.mode,
    ownerId: dto.owner_id,
    status: dto.status,
    settings: {
      maxPlayers: dto.max_players,
      allowAiFill: dto.allow_ai_fill,
      voiceEnabled: dto.voice_enabled,
    },
    seats,
  };
}

function mapGameDto(dto: GameStateDto): GameState {
  const normalizedPhase: GamePhase =
    dto.phase === 'day'
      ? 'discussion'
      : dto.phase === 'ended'
      ? 'voting'
      : (dto.phase as GamePhase);

  const players: PlayerState[] = dto.players.map(player => ({
    id: player.user_id,
    nickname: player.display_name,
    isAI: player.is_ai,
    alive: player.alive,
    seat: player.seat,
    role: player.role || '未知',
    alignment: (player.alignment as PlayerState['alignment']) || 'human',
  }));

  return {
    id: dto.game_id,
    roomId: dto.room_id,
    phase: normalizedPhase,
    round: dto.round,
    countdown: dto.countdown,
    players,
    timeline: buildTimeline(normalizedPhase),
    hostLog:
      dto.host_log?.map(entry => ({ id: entry.id, text: entry.text })) || [],
    chat:
      dto.chat?.map(entry => ({
        id: entry.id,
        from: entry.from,
        channel: entry.channel,
        text: entry.text,
        timestamp: entry.timestamp,
      })) || [],
    actions: {
      canSpeak: !!dto.can_act?.speak,
      canVote: !!dto.can_act?.vote,
      canUseSkill: !!dto.can_act?.skill,
    },
  };
}

const PHASE_ORDER: GamePhase[] = ['night', 'discussion', 'voting'];

function buildTimeline(phase: GamePhase): PhaseTimelineItem[] {
  return PHASE_ORDER.map(key => {
    let status: PhaseTimelineItem['status'] = 'upcoming';
    const activeIndex = PHASE_ORDER.indexOf(phase);
    const index = PHASE_ORDER.indexOf(key);
    if (index < activeIndex) {
      status = 'done';
    } else if (index === activeIndex) {
      status = 'active';
    }
    return {
      key,
      label:
        key === 'night' ? '夜晚行动' : key === 'discussion' ? '白天发言' : '公投阶段',
      status,
    };
  });
}

function buildResultFromGame(dto: GameStateDto): GameResult {
  const winningAlignment =
    dto.players.filter(p => p.alive && p.alignment === 'human').length > 0
      ? 'human'
      : 'ai';
  return {
    title: winningAlignment === 'human' ? '人类阵营胜利' : 'AI 阵营胜利',
    subtitle: '最终结果由实时对局状态生成，更多细节请参考后端统计接口。',
    winningAlignment,
    rounds: dto.round,
    highlights: [],
    mvpId: dto.players[0]?.user_id || '',
    players: dto.players.map(player => ({
      id: player.user_id,
      nickname: player.display_name,
      role: player.role || '未知',
      alignment: (player.alignment as PlayerState['alignment']) || 'human',
      survived: player.alive,
      isAI: player.is_ai,
    })),
  };
}
  const reportRoomError = useCallback((message: string) => {
    setRoomError(message);
    showToast(message);
  }, []);

  const reportGameError = useCallback((message: string) => {
    setGameError(message);
    showToast(message);
  }, []);
