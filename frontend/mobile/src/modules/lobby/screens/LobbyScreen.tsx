import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { colors, radius, spacing } from '@core/config/theme';
import { useAuth } from '@core/store/AuthContext';
import { LinearGradient } from 'expo-linear-gradient';
import { useGameState } from '@core/store/GameContext';

export default function LobbyScreen() {
  const { user } = useAuth();
  const { room, game, createQuickRoom, roomLoading, roomError } = useGameState();
  const navigation = useNavigation<any>();

  const handleQuickMatch = async () => {
    await createQuickRoom();
    navigation.navigate('Room');
  };

  const handleCreateRoom = () => {
    navigation.navigate('Room');
  };

  const phaseText: Record<string, string> = {
    night: '夜晚行动',
    discussion: '白天发言',
    voting: '公投阶段',
  };

  const seatsFilled = room
    ? room.seats.filter(seat => seat.occupant).length
    : 0;
  const currentPhase = game ? phaseText[game.phase] || '进行中' : '未开局';
  const currentRound = game ? `第 ${game.round} 轮` : '--';
  const countdown = game ? `${game.countdown}s` : '--';

  return (
    <View style={styles.container}>
      <ScrollView
        contentContainerStyle={styles.scroll}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.header}>
          <View>
            <Text style={styles.greeting}>
              晚上好，{user?.nickname || '审讯官'}
            </Text>
            <Text style={styles.caption}>随时开一局，排查潜伏的 AI</Text>
          </View>
          <View style={styles.badge}>
            <Text style={styles.badgeText}>MVP</Text>
          </View>
        </View>

        <TouchableOpacity
          style={[styles.heroCard, roomLoading && styles.heroDisabled]}
          onPress={handleQuickMatch}
          disabled={roomLoading}
        >
          <LinearGradient
            colors={['#facc15', '#f97316']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.heroInner}
          >
            <Text style={styles.heroTitle}>一键开局 · 图灵杀</Text>
            <Text style={styles.heroSubtitle}>
              2–5 人真人 + AI 填位，30 秒内自动组成一桌。
            </Text>
            <View style={styles.heroTagRow}>
              <View style={styles.heroTag}>
                <Text style={styles.heroTagText}>AI 主持</Text>
              </View>
              <View style={styles.heroTag}>
            <Text style={styles.heroTagText}>潜伏推理</Text>
          </View>
        </View>
          </LinearGradient>
        </TouchableOpacity>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>模式选择</Text>

          <View style={styles.modesRow}>
            <TouchableOpacity
              style={[styles.modeCard, roomLoading && styles.modeDisabled]}
              onPress={handleQuickMatch}
              disabled={roomLoading}
            >
              <Text style={styles.modeTitle}>快速匹配</Text>
              <Text style={styles.modeDesc}>系统自动匹配玩家和 AI</Text>
              <Text style={styles.modeMeta}>推荐初次体验</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.modeCard}
              onPress={handleCreateRoom}
            >
              <Text style={styles.modeTitle}>开设房间</Text>
              <Text style={styles.modeDesc}>邀请好友 + AI 填位</Text>
              <Text style={styles.modeMeta}>适合熟人开黑</Text>
            </TouchableOpacity>
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>当前房间</Text>
          {room ? (
            <View style={styles.roomCard}>
              <View style={{ flex: 1 }}>
                <Text style={styles.roomTitle}>房间 {room.code || room.id}</Text>
                <Text style={styles.roomMeta}>
                  {room.mode} · {seatsFilled}/{room.settings.maxPlayers} 人
                </Text>
                <Text style={styles.roomMeta}>
                  状态：{room.status === 'waiting' ? '等待准备' : '对局进行中'}
                </Text>
              </View>
              <TouchableOpacity
                style={styles.roomButton}
                onPress={() => navigation.navigate('Room')}
              >
                <Text style={styles.roomButtonText}>
                  {room.status === 'waiting' ? '进入房间' : '回到对局'}
                </Text>
              </TouchableOpacity>
            </View>
          ) : (
            <Text style={styles.emptyText}>
              目前没有活跃房间，点击「快速匹配」即可创建。
            </Text>
          )}
          {roomLoading && (
            <Text style={styles.loadingText}>正在创建或刷新房间...</Text>
          )}
          {roomError && <Text style={styles.errorText}>{roomError}</Text>}
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>实时情报</Text>
          <View style={styles.statsRow}>
            <View style={styles.statCard}>
              <Text style={styles.statLabel}>当前阶段</Text>
              <Text style={styles.statValue}>{currentPhase}</Text>
            </View>
            <View style={styles.statCard}>
              <Text style={styles.statLabel}>轮次</Text>
              <Text style={styles.statValue}>{currentRound}</Text>
            </View>
            <View style={styles.statCard}>
              <Text style={styles.statLabel}>倒计时</Text>
              <Text style={styles.statValue}>{countdown}</Text>
            </View>
          </View>
          {!game && <Text style={styles.emptyText}>尚未开始对局</Text>}
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  scroll: {
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.xl,
    paddingBottom: spacing.xxl,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.xl,
  },
  greeting: {
    fontSize: 20,
    fontWeight: '700',
    color: colors.text,
  },
  caption: {
    fontSize: 13,
    color: colors.textSoft,
    marginTop: spacing.sm,
  },
  badge: {
    backgroundColor: colors.card,
    borderRadius: radius.pill,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
  },
  badgeText: {
    fontSize: 12,
    color: colors.primary,
  },
  heroCard: {
    borderRadius: radius.lg,
    overflow: 'hidden',
    marginBottom: spacing.xl,
  },
  heroDisabled: {
    opacity: 0.7,
  },
  heroInner: {
    padding: spacing.xl,
  },
  heroTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: '#000',
    marginBottom: spacing.sm,
  },
  heroSubtitle: {
    fontSize: 13,
    color: '#111827',
    marginBottom: spacing.lg,
  },
  heroTagRow: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  heroTag: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    borderRadius: radius.pill,
    backgroundColor: 'rgba(17,24,39,0.16)',
  },
  heroTagText: {
    fontSize: 11,
    color: '#111827',
  },
  section: {
    marginBottom: spacing.xl,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.text,
    marginBottom: spacing.md,
  },
  modesRow: {
    flexDirection: 'row',
    gap: spacing.md,
  },
  modeCard: {
    flex: 1,
    backgroundColor: colors.card,
    borderRadius: radius.lg,
    padding: spacing.lg,
  },
  modeDisabled: {
    opacity: 0.6,
  },
  modeTitle: {
    fontSize: 15,
    fontWeight: '600',
    color: colors.text,
    marginBottom: spacing.sm,
  },
  modeDesc: {
    fontSize: 12,
    color: colors.textSoft,
    marginBottom: spacing.lg,
  },
  modeMeta: {
    fontSize: 11,
    color: colors.accent,
  },
  roomCard: {
    backgroundColor: colors.card,
    borderRadius: radius.lg,
    padding: spacing.lg,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.lg,
  },
  roomTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.text,
  },
  roomMeta: {
    fontSize: 12,
    color: colors.textSoft,
    marginTop: spacing.xs,
  },
  roomButton: {
    borderRadius: radius.pill,
    backgroundColor: colors.primary,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
  },
  roomButtonText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#000',
  },
  statsRow: {
    flexDirection: 'row',
    gap: spacing.md,
  },
  statCard: {
    flex: 1,
    backgroundColor: colors.cardAlt,
    borderRadius: radius.lg,
    padding: spacing.md,
  },
  statLabel: {
    fontSize: 12,
    color: colors.textSoft,
    marginBottom: spacing.sm,
  },
  statValue: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.text,
  },
  emptyText: {
    fontSize: 12,
    color: colors.textSoft,
    marginTop: spacing.sm,
  },
  loadingText: {
    fontSize: 12,
    color: colors.accent,
    marginTop: spacing.xs,
  },
  errorText: {
    fontSize: 12,
    color: colors.danger,
    marginTop: spacing.xs,
  },
});
