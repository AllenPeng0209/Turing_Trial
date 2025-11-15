import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { colors, radius, spacing } from '@core/config/theme';
import { useAuth } from '@core/store/AuthContext';
import { useGameState } from '@core/store/GameContext';

export default function ProfileScreen() {
  const { user } = useAuth();
  const { result } = useGameState();

  return (
    <View style={styles.container}>
      <View style={styles.card}>
        <View style={styles.avatar} />
        <Text style={styles.name}>{user?.nickname || '未命名审讯官'}</Text>
        <Text style={styles.meta}>图灵杀 · 体验服</Text>
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>最近战绩</Text>
        {result ? (
          <>
            <Text style={styles.sectionText}>
              {result.title} · {result.rounds} 轮 ·{' '}
              {result.winningAlignment === 'human' ? '人类胜利' : 'AI 胜利'}
            </Text>
            <Text style={styles.sectionHighlight}>
              高光：{result.highlights.join(' / ') || '等待数据'}
            </Text>
          </>
        ) : (
          <Text style={styles.sectionText}>暂无对局记录</Text>
        )}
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
  },
  card: {
    alignItems: 'center',
    marginBottom: spacing.xl,
  },
  avatar: {
    width: 80,
    height: 80,
    borderRadius: radius.lg,
    backgroundColor: colors.card,
    marginBottom: spacing.md,
  },
  name: {
    fontSize: 18,
    fontWeight: '700',
    color: colors.text,
  },
  meta: {
    fontSize: 12,
    color: colors.textSoft,
    marginTop: spacing.sm,
  },
  section: {
    backgroundColor: colors.card,
    borderRadius: radius.lg,
    padding: spacing.lg,
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.text,
    marginBottom: spacing.sm,
  },
  sectionText: {
    fontSize: 12,
    color: colors.textSoft,
  },
  sectionHighlight: {
    marginTop: spacing.sm,
    fontSize: 12,
    color: colors.accent,
  },
});
