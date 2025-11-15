import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
} from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { RootStackParamList } from '@navigation/index';
import { colors, radius, spacing } from '@core/config/theme';
import { useGameState } from '@core/store/GameContext';

type Props = NativeStackScreenProps<RootStackParamList, 'Result'>;

export default function ResultScreen({ navigation }: Props) {
  const { result, resetSession, createQuickRoom } = useGameState();

  const handlePlayAgain = async () => {
    resetSession();
    await createQuickRoom();
    navigation.replace('Room');
  };

  const handleBackHome = () => {
    resetSession();
    navigation.navigate('MainTabs');
  };

  if (!result) {
    return (
      <View style={[styles.container, styles.emptyContainer]}>
        <Text style={styles.emptyText}>暂无结算数据</Text>
        <TouchableOpacity style={styles.primaryButton} onPress={handleBackHome}>
          <Text style={styles.primaryText}>返回大厅</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <ScrollView
        contentContainerStyle={styles.scroll}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.banner}>
          <Text style={styles.bannerLabel}>
            {result.winningAlignment === 'human' ? '人类阵营' : 'AI 阵营'}
          </Text>
          <Text style={styles.bannerTitle}>{result.title}</Text>
          <Text style={styles.bannerSubtitle}>{result.subtitle}</Text>

          <View style={styles.badgeRow}>
            <View style={styles.roundBadge}>
              <Text style={styles.roundText}>{result.rounds} 轮</Text>
              <Text style={styles.roundSub}>完成对局</Text>
            </View>
            <View style={styles.highlights}>
              {result.highlights.map(item => (
                <View key={item} style={styles.highlightChip}>
                  <Text style={styles.highlightText}>{item}</Text>
                </View>
              ))}
            </View>
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>玩家身份回放</Text>
          {result.players.map(player => (
            <View key={player.id} style={styles.playerRow}>
              <View style={styles.playerInfo}>
                <View
                  style={[
                    styles.avatar,
                    player.alignment === 'ai' && styles.avatarAI,
                    !player.survived && styles.avatarDead,
                  ]}
                />
                <View>
                  <Text style={styles.playerName}>
                    {player.nickname}
                    {player.id === result.mvpId && (
                      <Text style={styles.mvpTag}> · MVP</Text>
                    )}
                  </Text>
                  <Text style={styles.playerRole}>
                    {player.role} ·{' '}
                    {player.alignment === 'human' ? '人类阵营' : 'AI 阵营'}
                  </Text>
                </View>
              </View>
              <Text
                style={[
                  styles.playerStatus,
                  {
                    color: player.survived ? colors.primary : colors.textSoft,
                  },
                ]}
              >
                {player.survived ? '存活' : '出局'}
              </Text>
            </View>
          ))}
        </View>
      </ScrollView>

      <View style={styles.footer}>
        <TouchableOpacity style={styles.primaryButton} onPress={handlePlayAgain}>
          <Text style={styles.primaryText}>复盘并再开一局</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.secondaryButton} onPress={handleBackHome}>
          <Text style={styles.secondaryText}>返回大厅</Text>
        </TouchableOpacity>
      </View>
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
  banner: {
    backgroundColor: colors.cardAlt,
    borderRadius: radius.lg,
    padding: spacing.xl,
    marginBottom: spacing.xl,
  },
  bannerLabel: {
    fontSize: 13,
    color: colors.textSoft,
    marginBottom: spacing.xs,
  },
  bannerTitle: {
    fontSize: 24,
    fontWeight: '800',
    color: colors.text,
  },
  bannerSubtitle: {
    fontSize: 13,
    color: colors.textSoft,
    marginTop: spacing.sm,
    lineHeight: 20,
  },
  badgeRow: {
    flexDirection: 'row',
    marginTop: spacing.lg,
    gap: spacing.md,
  },
  roundBadge: {
    backgroundColor: colors.backgroundAlt,
    borderRadius: radius.md,
    padding: spacing.md,
    alignItems: 'center',
    minWidth: 90,
  },
  roundText: {
    fontSize: 18,
    fontWeight: '700',
    color: colors.primary,
  },
  roundSub: {
    fontSize: 11,
    color: colors.textSoft,
    marginTop: spacing.xs,
  },
  highlights: {
    flex: 1,
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  highlightChip: {
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
  },
  highlightText: {
    fontSize: 12,
    color: colors.text,
  },
  section: {
    backgroundColor: colors.card,
    borderRadius: radius.lg,
    padding: spacing.lg,
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.text,
    marginBottom: spacing.md,
  },
  playerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  playerInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  avatar: {
    width: 48,
    height: 48,
    borderRadius: radius.md,
    backgroundColor: colors.backgroundAlt,
  },
  avatarAI: {
    borderWidth: 1,
    borderColor: colors.accent,
  },
  avatarDead: {
    opacity: 0.5,
  },
  playerName: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.text,
  },
  mvpTag: {
    fontSize: 12,
    color: colors.primary,
  },
  playerRole: {
    fontSize: 12,
    color: colors.textSoft,
    marginTop: spacing.xs,
  },
  playerStatus: {
    fontSize: 13,
    fontWeight: '600',
  },
  footer: {
    paddingHorizontal: spacing.xl,
    paddingBottom: spacing.xl,
    paddingTop: spacing.md,
  },
  primaryButton: {
    borderRadius: radius.pill,
    backgroundColor: colors.primary,
    paddingVertical: spacing.md,
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  primaryText: {
    fontSize: 15,
    fontWeight: '700',
    color: '#000',
  },
  secondaryButton: {
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.border,
    paddingVertical: spacing.md,
    alignItems: 'center',
  },
  secondaryText: {
    fontSize: 14,
    color: colors.textSoft,
  },
  emptyContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.xl,
    backgroundColor: colors.background,
  },
  emptyText: {
    fontSize: 14,
    color: colors.textSoft,
    marginBottom: spacing.lg,
  },
});
