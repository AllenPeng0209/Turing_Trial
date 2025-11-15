import { AppError, EVENT_TOPICS, EventPublisher, RoomSnapshot, RoomSettings, createLogger, nowIso } from '@turing_trial/common';
import type { Logger } from '@turing_trial/common';
import { nanoid } from 'nanoid';
import { RoomRepository } from '../repositories/roomRepository';
import { RoomCache } from './roomCache';
import { GameServiceClient, type StartGamePlayerInput } from './gameClient';
import type { RoomServiceConfig } from '../config/env';

export interface UserContext {
  userId: string;
  nickname: string;
  avatarUrl?: string | null;
}

export interface CreateRoomInput extends RoomSettings { }

export class RoomService {
  private readonly logger: Logger;

  constructor(
    private readonly repository: RoomRepository,
    private readonly cache: RoomCache,
    private readonly publisher: EventPublisher,
    private readonly gameClient: GameServiceClient,
    private readonly config: RoomServiceConfig,
    logger?: Logger,
  ) {
    this.logger = logger ?? createLogger({ name: 'room-service' });
  }

  async createRoom(owner: UserContext, payload: CreateRoomInput) {
    const code = this.generateRoomCode();
    const snapshot = await this.repository.createRoom({ owner, settings: payload, code });
    await this.persistSnapshot(snapshot, 'ROOM_CREATED');
    return snapshot;
  }

  async getRoom(roomId: string) {
    return this.loadSnapshotOrThrow(roomId);
  }

  async joinRoom(roomId: string, user: UserContext) {
    const snapshot = await this.loadSnapshotOrThrow(roomId);
    if (snapshot.status !== 'waiting') {
      throw new AppError({ code: 'CONFLICT', statusCode: 409, message: '房间已开局，无法加入' });
    }
    if (snapshot.members.some((member) => member.userId === user.userId)) {
      return snapshot;
    }
    if (snapshot.members.length >= snapshot.maxPlayers) {
      throw new AppError({ code: 'CONFLICT', statusCode: 409, message: '房间已满' });
    }

    const seat = await this.repository.getNextSeat(roomId);
    await this.repository.addMember({ roomId, userId: user.userId, nickname: user.nickname, avatarUrl: user.avatarUrl, seat });
    const updated = await this.loadSnapshotOrThrow(roomId, true);
    await this.persistSnapshot(updated, 'ROOM_UPDATED');
    return updated;
  }

  async joinRoomByCode(code: string, user: UserContext) {
    const snapshot = await this.repository.getRoomByCode(code);
    if (!snapshot) {
      throw new AppError({ code: 'NOT_FOUND', statusCode: 404, message: '房间不存在或邀请码错误' });
    }
    return this.joinRoom(snapshot.id, user);
  }

  async leaveRoom(roomId: string, userId: string) {
    const snapshot = await this.loadSnapshotOrThrow(roomId);
    const member = snapshot.members.find((m) => m.userId === userId);
    if (!member) {
      return snapshot;
    }

    await this.repository.markMemberLeft(roomId, userId);
    if (snapshot.ownerId === userId) {
      const nextOwner = snapshot.members.find((m) => m.userId !== userId);
      await this.repository.updateOwner(roomId, nextOwner?.userId ?? null);
    }

    const updated = await this.loadSnapshot(roomId, true);
    if (!updated || !updated.members.length) {
      await this.repository.setStatus(roomId, 'closed');
      await this.cache.remove(roomId);
      await this.publisher.publish(EVENT_TOPICS.rooms, {
        type: 'ROOM_CLOSED',
        payload: { roomId },
        roomId,
        timestamp: nowIso(),
      });
      return null;
    }

    await this.persistSnapshot(updated, 'ROOM_UPDATED');
    return updated;
  }

  async setReady(roomId: string, userId: string, ready: boolean) {
    await this.repository.setReady(roomId, userId, ready);
    const snapshot = await this.loadSnapshotOrThrow(roomId, true);
    await this.persistSnapshot(snapshot, 'ROOM_UPDATED');
    return snapshot;
  }

  async startGame(roomId: string, userId: string) {
    const snapshot = await this.loadSnapshotOrThrow(roomId);
    if (snapshot.ownerId !== userId) {
      throw new AppError({ code: 'FORBIDDEN', statusCode: 403, message: '只有房主可以开始游戏' });
    }
    if (snapshot.status !== 'waiting') {
      throw new AppError({ code: 'CONFLICT', statusCode: 409, message: '房间状态异常，无法开始' });
    }
    if (snapshot.members.length < 4) {
      throw new AppError({ code: 'CONFLICT', statusCode: 409, message: '人数不足，至少需要 4 名玩家' });
    }
    const humanCount = snapshot.members.filter((member) => !member.isAi).length;
    if (humanCount < this.config.MIN_REAL_PLAYERS) {
      throw new AppError({ code: 'CONFLICT', statusCode: 409, message: '至少需要两名真人玩家' });
    }
    const unready = snapshot.members.filter((member) => !member.ready);
    if (unready.length) {
      throw new AppError({ code: 'CONFLICT', statusCode: 409, message: '仍有玩家未准备' });
    }

    const playerInputs: StartGamePlayerInput[] = snapshot.members.map((member) => ({
      user_id: member.isAi ? null : member.userId,
      display_name: member.nickname,
      is_ai: member.isAi,
      seat: member.seat,
    }));

    const aiNeeded = snapshot.allowAiFill ? Math.max(0, snapshot.maxPlayers - snapshot.members.length) : 0;
    const aiToCreate = Math.min(aiNeeded, this.config.MAX_AI_PLAYERS);
    for (let i = 0; i < aiToCreate; i += 1) {
      const seat = snapshot.members.length + i + 1;
      playerInputs.push({ user_id: null, display_name: `智能体-${seat}`, is_ai: true, seat });
    }

    await this.gameClient.startGame({ room_id: roomId, mode: snapshot.mode, players: playerInputs });
    await this.repository.setStatus(roomId, 'playing');
    const updated = await this.loadSnapshotOrThrow(roomId, true);
    await this.persistSnapshot(updated, 'ROOM_UPDATED');
    return updated;
  }

  private async persistSnapshot(snapshot: RoomSnapshot, eventType: 'ROOM_CREATED' | 'ROOM_UPDATED') {
    await this.cache.save(snapshot);
    await this.publisher.publish(EVENT_TOPICS.rooms, {
      type: eventType,
      payload: snapshot,
      roomId: snapshot.id,
      timestamp: nowIso(),
    });
  }

  private async loadSnapshot(roomId: string, refresh = false): Promise<RoomSnapshot | null> {
    if (!refresh) {
      const cached = await this.cache.get(roomId);
      if (cached) return cached;
    }
    return this.repository.getRoomSnapshot(roomId);
  }

  private async loadSnapshotOrThrow(roomId: string, refresh = false) {
    const snapshot = await this.loadSnapshot(roomId, refresh);
    if (!snapshot) {
      throw new AppError({ code: 'NOT_FOUND', statusCode: 404, message: '房间不存在' });
    }
    return snapshot;
  }

  private generateRoomCode() {
    return nanoid(6).toUpperCase();
  }
}
