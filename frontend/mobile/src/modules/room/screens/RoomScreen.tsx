import React, { useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  FlatList,
  Switch,
  Share,
} from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { RootStackParamList } from '@navigation/index';
import { colors, radius, spacing } from '@core/config/theme';
import { useAuth } from '@core/store/AuthContext';
import { useGameState } from '@core/store/GameContext';

type Props = NativeStackScreenProps<RootStackParamList, 'Room'>;

export default function RoomScreen({ navigation }: Props) {
  const { user } = useAuth();
  const {
    room,
    roomLoading,
    roomError,
    gameLoading,
    createQuickRoom,
    refreshRoom,
    startMatch,
    toggleReady,
    updateRoomSettings,
    leaveRoom,
  } = useGameState();

  const stats = useMemo(() => {
    if (!room) {
      return { occupied: 0, ready: 0, aiPlayers: 0 };
    }
    const occupied = room.seats.filter(seat => !!seat.occupant);
    const readyCount = occupied.filter(seat => seat.ready).length;
    const aiPlayers = occupied.filter(seat => seat.occupant?.isAI).length;
    return {
      occupied: occupied.length,
      ready: readyCount,
      aiPlayers,
    };
  }, [room]);

  const mySeat = useMemo(() => {
    if (!room || !user) {
      return undefined;
    }
    return room.seats.find(seat => seat.occupant?.id === user.id);
  }, [room, user]);

  const canStart =
    room &&
    stats.occupied >= 4 &&
    stats.ready === stats.occupied &&
    room.status === 'waiting' &&
    user?.id === room.ownerId;
  const isHost = room && user?.id === room.ownerId;

  const handleStartGame = async () => {
    await startMatch();
    navigation.navigate('Game');
  };

  const handleAdjustPlayers = (delta: number) => {
    if (!room || !isHost) {
      return;
    }
    const next = Math.min(
      8,
      Math.max(4, room.settings.maxPlayers + delta),
    );
    updateRoomSettings({ maxPlayers: next });
  };

  const handleToggleSetting = (type: 'ai' | 'voice', value: boolean) => {
    if (!isHost) {
      return;
    }
    if (type === 'ai') {
      updateRoomSettings({ allowAiFill: value });
    } else {
      updateRoomSettings({ voiceEnabled: value });
    }
  };

  const handleShareRoom = async () => {
    if (!room) {
      return;
    }
    await Share.share({
      message: `房间号：${room.code || room.id}\n一起加入 turing_trial 图灵杀！`,
    });
  };

  if (!room) {
    return (
      <View style={[styles.container, styles.centered]}>
        <Text style={styles.emptyState}>
          暂无房间，请在大厅中点击「快速匹配」创建。
        </Text>
        <TouchableOpacity
          style={styles.primaryButton}
          onPress={createQuickRoom}
          disabled={roomLoading}
        >
          <Text style={styles.primaryText}>
            {roomLoading ? '创建中...' : '创建房间'}
          </Text>
        </TouchableOpacity>
        {roomError && <Text style={styles.errorText}>{roomError}</Text>}
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <View>
          <Text style={styles.title}>
            房间 {room.code || room.id} · {room.mode}
          </Text>
          <Text style={styles.subtitle}>
            状态：{room.status === 'waiting' ? '等待准备' : '对局进行中'}
          </Text>
        </View>
        <View style={styles.headerActions}>
          <View style={styles.ownerBadge}>
            <Text style={styles.ownerText}>
              房主 · {room.ownerId === user?.id ? '你' : user?.nickname || '未知'}
            </Text>
          </View>
          <TouchableOpacity style={styles.leaveButton} onPress={leaveRoom}>
            <Text style={styles.leaveText}>离开</Text>
          </TouchableOpacity>
        </View>
      </View>

      <View style={styles.infoCard}>
        <View style={styles.infoRow}>
          <View style={styles.infoItem}>
            <Text style={styles.infoLabel}>当前人数</Text>
            <Text style={styles.infoValue}>
              {stats.occupied}/{room.settings.maxPlayers}
            </Text>
          </View>
          <View style={styles.infoItem}>
            <Text style={styles.infoLabel}>AI 填位</Text>
            <Text style={styles.infoValue}>{stats.aiPlayers} 位</Text>
          </View>
          <View style={styles.infoItem}>
            <Text style={styles.infoLabel}>准备完成</Text>
            <Text style={styles.infoValue}>{stats.ready} 人</Text>
          </View>
        </View>
        <View style={styles.settingRow}>
          <View>
            <Text style={styles.settingLabel}>自动补 AI 填位</Text>
            <Text style={styles.settingHelper}>
              人数不足时自动加入 AI 玩家
            </Text>
          </View>
          <Switch
            value={room.settings.allowAiFill}
            onValueChange={value => handleToggleSetting('ai', value)}
            disabled={!isHost}
            trackColor={{ true: colors.primary, false: colors.border }}
            thumbColor="#111"
          />
        </View>
        <View style={styles.settingRow}>
          <View>
            <Text style={styles.settingLabel}>语音发言</Text>
            <Text style={styles.settingHelper}>开启后优先语音匹配</Text>
          </View>
          <Switch
            value={room.settings.voiceEnabled}
            onValueChange={value => handleToggleSetting('voice', value)}
            disabled={!isHost}
            trackColor={{ true: colors.primary, false: colors.border }}
            thumbColor="#111"
          />
        </View>
        <View style={styles.settingRow}>
          <View>
            <Text style={styles.settingLabel}>人数上限</Text>
            <Text style={styles.settingHelper}>4-8 人</Text>
          </View>
          <View style={styles.counterRow}>
            <TouchableOpacity
              style={[
                styles.counterButton,
                (!isHost || room.settings.maxPlayers <= 4) && styles.counterDisabled,
              ]}
              onPress={() => handleAdjustPlayers(-1)}
              disabled={!isHost || room.settings.maxPlayers <= 4}
            >
              <Text style={styles.counterText}>-</Text>
            </TouchableOpacity>
            <Text style={styles.counterValue}>{room.settings.maxPlayers}</Text>
            <TouchableOpacity
              style={[
                styles.counterButton,
                (!isHost || room.settings.maxPlayers >= 8) && styles.counterDisabled,
              ]}
              onPress={() => handleAdjustPlayers(1)}
              disabled={!isHost || room.settings.maxPlayers >= 8}
            >
              <Text style={styles.counterText}>+</Text>
            </TouchableOpacity>
          </View>
        </View>
        <Text style={styles.notice}>
          房间配置以服务器为准，若需调整请使用后端提供的设置接口。
        </Text>
        {mySeat && (
          <View style={styles.readyRow}>
            <Text style={styles.readyLabel}>
              我的状态：{mySeat.ready ? '已准备' : '未准备'}
            </Text>
            <TouchableOpacity
              style={[
                styles.readyButton,
                room.status !== 'waiting' && styles.readyButtonDisabled,
              ]}
              onPress={toggleReady}
              disabled={room.status !== 'waiting'}
            >
              <Text style={styles.readyButtonText}>
                {mySeat.ready ? '取消准备' : '准备就绪'}
              </Text>
            </TouchableOpacity>
          </View>
        )}
      </View>

      <FlatList
        data={room.seats}
        keyExtractor={item => item.id}
        numColumns={2}
        columnWrapperStyle={styles.row}
        contentContainerStyle={styles.listContent}
        renderItem={({ item }) => (
          <View
            style={[
              styles.seatCard,
              item.occupant?.isAI && styles.aiSeat,
              !item.occupant && styles.emptySeat,
            ]}
          >
            <View style={styles.avatar} />
            <Text style={styles.seatName}>
              {item.occupant ? item.occupant.nickname : '空位'}
            </Text>
            <Text style={styles.seatMeta}>
              {item.occupant
                ? item.occupant.isAI
                  ? 'AI 玩家'
                  : '真人玩家'
                : room.settings.allowAiFill
                  ? '等待 AI 填位'
                  : '邀请好友加入'}
            </Text>
            <View style={styles.readyBadgeWrapper}>
              <Text
                style={[
                  styles.readyBadge,
                  {
                    color: item.occupant
                      ? item.ready
                        ? colors.primary
                        : colors.textSoft
                      : colors.textSoft,
                  },
                ]}
              >
                {item.occupant ? (item.ready ? '已准备' : '未准备') : '空位'}
              </Text>
            </View>
          </View>
        )}
      />

      <View style={styles.footer}>
        <View style={styles.footerRow}>
          <TouchableOpacity
            style={styles.secondaryButton}
            onPress={refreshRoom}
            disabled={roomLoading}
          >
            <Text style={styles.secondaryText}>
              {roomLoading ? '刷新中...' : '刷新房间'}
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.secondaryButton}
            onPress={handleShareRoom}
          >
            <Text style={styles.secondaryText}>分享房号</Text>
          </TouchableOpacity>
        </View>
        <TouchableOpacity
          style={[
            styles.primaryButton,
            (!canStart || gameLoading) && styles.primaryDisabled,
          ]}
          onPress={handleStartGame}
          disabled={!canStart || gameLoading}
        >
          <Text style={styles.primaryText}>
            {gameLoading
              ? '启动中...'
              : canStart
                ? '开始游戏'
                : '等待玩家准备'}
          </Text>
        </TouchableOpacity>
        {roomError && <Text style={styles.errorText}>{roomError}</Text>}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.xl,
    paddingBottom: spacing.lg,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.lg,
  },
  title: {
    fontSize: 18,
    fontWeight: '700',
    color: colors.text,
  },
  subtitle: {
    fontSize: 12,
    color: colors.textSoft,
    marginTop: spacing.sm,
  },
  ownerBadge: {
    backgroundColor: colors.card,
    borderRadius: radius.pill,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
  },
  ownerText: {
    fontSize: 11,
    color: colors.textSoft,
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  leaveButton: {
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
  },
  leaveText: {
    fontSize: 12,
    color: colors.textSoft,
  },
  listContent: {
    paddingVertical: spacing.md,
  },
  row: {
    justifyContent: 'space-between',
    marginBottom: spacing.md,
  },
  infoCard: {
    backgroundColor: colors.card,
    borderRadius: radius.lg,
    padding: spacing.lg,
    marginBottom: spacing.md,
  },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: spacing.md,
  },
  infoItem: {
    alignItems: 'center',
    flex: 1,
  },
  infoLabel: {
    fontSize: 12,
    color: colors.textSoft,
  },
  infoValue: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.text,
    marginTop: spacing.xs,
  },
  settingRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.sm,
    gap: spacing.md,
  },
  settingLabel: {
    fontSize: 13,
    color: colors.text,
  },
  settingHelper: {
    fontSize: 11,
    color: colors.textSoft,
    marginTop: spacing.xs,
  },
  notice: {
    fontSize: 11,
    color: colors.textSoft,
    marginTop: spacing.xs,
  },
  readyRow: {
    marginTop: spacing.md,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  readyLabel: {
    fontSize: 13,
    color: colors.text,
  },
  readyButton: {
    borderRadius: radius.pill,
    backgroundColor: colors.primary,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
  },
  readyButtonDisabled: {
    backgroundColor: colors.cardAlt,
  },
  readyButtonText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#000',
  },
  counterRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  counterButton: {
    width: 32,
    height: 32,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  counterDisabled: {
    opacity: 0.3,
  },
  counterText: {
    fontSize: 16,
    color: colors.text,
  },
  counterValue: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.text,
  },
  seatCard: {
    flex: 1,
    backgroundColor: colors.card,
    borderRadius: radius.lg,
    padding: spacing.md,
    marginHorizontal: spacing.xs,
    alignItems: 'center',
  },
  aiSeat: {
    borderWidth: 1,
    borderColor: colors.accent,
  },
  emptySeat: {
    borderStyle: 'dashed',
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: 'transparent',
  },
  avatar: {
    width: 60,
    height: 60,
    borderRadius: radius.lg,
    backgroundColor: colors.backgroundAlt,
    marginBottom: spacing.sm,
  },
  seatName: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.text,
  },
  seatMeta: {
    fontSize: 11,
    color: colors.textSoft,
    marginTop: spacing.xs,
  },
  readyBadgeWrapper: {
    marginTop: spacing.sm,
  },
  readyBadge: {
    fontSize: 11,
  },
  footer: {
    marginTop: spacing.lg,
  },
  secondaryButton: {
    flex: 1,
    marginHorizontal: spacing.xs,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.border,
    paddingVertical: spacing.sm,
    alignItems: 'center',
  },
  secondaryText: {
    fontSize: 14,
    color: colors.textSoft,
  },
  primaryButton: {
    borderRadius: radius.pill,
    backgroundColor: colors.primary,
    paddingVertical: spacing.sm,
    alignItems: 'center',
    marginTop: spacing.md,
  },
  primaryText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#000',
  },
  footerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  primaryDisabled: {
    opacity: 0.4,
  },
  centered: {
    justifyContent: 'center',
    alignItems: 'center',
    gap: spacing.md,
  },
  emptyState: {
    fontSize: 14,
    color: colors.text,
    textAlign: 'center',
  },
  errorText: {
    fontSize: 12,
    color: colors.danger,
    textAlign: 'center',
  },
});
