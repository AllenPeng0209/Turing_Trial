import React, { useEffect, useMemo, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  FlatList,
  ScrollView,
  TextInput,
} from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { RootStackParamList } from '@navigation/index';
import { colors, radius, spacing } from '@core/config/theme';
import { useGameState } from '@core/store/GameContext';

type Props = NativeStackScreenProps<RootStackParamList, 'Game'>;

const ROLE_GUIDE: Record<string, { description: string; tip: string }> = {
  预言家: {
    description: '每个夜晚可查验一名玩家的阵营，谨慎公开信息。',
    tip: '优先保住可信玩家，必要时公开身份带节奏。',
  },
  女巫: {
    description: '拥有一瓶解药和一瓶毒药，夜晚自主决策保人或反击。',
    tip: '留意主持人提示，别因为心软送掉关键回合。',
  },
  狼人: {
    description: '夜间协同击杀，白天伪装成最可信的村民。',
    tip: '发言保持自洽，别急着爆身份。',
  },
  村民: {
    description: '专注倾听和投票，协助人类阵营锁定潜伏者。',
    tip: '找出逻辑漏洞，联合可信玩家推进票型。',
  },
  默认: {
    description: '等待主持人同步身份信息。',
    tip: '保持专注，按阶段提示行动。',
  },
};

const QUICK_PHRASES: Record<string, string[]> = {
  night: ['我查验了 2 号', '女巫保住关键身份', '狼人目标锁定跳预言'],
  discussion: ['按座位顺序发言', '2 号态度太保守', '请自报身份 + 过牌'],
  voting: ['我跟票 3 号', '建议保留一票', '投票前再总结一次'],
  default: ['主持人辛苦了', '信息不够，再分享一点'],
};

export default function GameScreen({ navigation }: Props) {
  const {
    game,
    gameLoading,
    pushChatMessage,
    advanceGamePhase,
    currentPlayer,
    identityRevealed,
    markIdentityRevealed,
    refreshGame,
  } = useGameState();
  const [activeTab, setActiveTab] = useState<'host' | 'chat'>('host');
  const [message, setMessage] = useState('');
  const [showIdentityCard, setShowIdentityCard] = useState(false);

  useEffect(() => {
    if (!identityRevealed) {
      setShowIdentityCard(true);
    }
  }, [identityRevealed]);

  const alivePlayers = useMemo(
    () => game?.players.filter(player => player.alive).length || 0,
    [game],
  );

  const phaseLabel: Record<string, string> = {
    night: `第 ${game?.round ?? 0} 夜 · 夜晚行动`,
    discussion: `第 ${game?.round ?? 0} 天 · 白天发言`,
    voting: `第 ${game?.round ?? 0} 天 · 公投阶段`,
  };

  const primaryActionLabel =
    game.phase === 'night'
      ? '夜间技能'
      : game.phase === 'voting'
      ? '跟随多数'
      : '我要发言';

  const identityInfo =
    ROLE_GUIDE[currentPlayer?.role || ''] ?? ROLE_GUIDE.默认;

  const quickPhrases =
    (game && QUICK_PHRASES[game.phase]) || QUICK_PHRASES.default;

  const handleExit = () => {
    navigation.navigate('Result');
  };

  const handleSendMessage = async () => {
    const trimmed = message.trim();
    if (!trimmed) {
      return;
    }
    await pushChatMessage(trimmed);
    setMessage('');
  };

  const handleQuickSend = async (phrase: string) => {
    await pushChatMessage(phrase);
  };

  const handleCloseIdentity = () => {
    markIdentityRevealed();
    setShowIdentityCard(false);
  };

  if (!game) {
    return (
      <View style={[styles.container, styles.centered]}>
        <Text style={styles.emptyState}>
          暂无对局数据，创建房间并开始游戏后即可查看。
        </Text>
        <TouchableOpacity
          style={styles.placeholderButton}
          onPress={refreshGame}
          disabled={gameLoading}
        >
          <Text style={styles.placeholderButtonText}>
            {gameLoading ? '拉取中...' : '刷新状态'}
          </Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <View>
            <Text style={styles.phase}>
              {phaseLabel[game?.phase || 'discussion']}
            </Text>
          <Text style={styles.phaseMeta}>
            剩余时间 {game?.countdown ?? '--'} 秒 · {alivePlayers} 人存活
          </Text>
        </View>
        <View style={styles.headerActions}>
          {currentPlayer && (
            <TouchableOpacity
              style={styles.roleBadge}
              onPress={() => setShowIdentityCard(true)}
            >
              <Text style={styles.roleBadgeText}>{currentPlayer.role}</Text>
            </TouchableOpacity>
          )}
          <TouchableOpacity onPress={handleExit} style={styles.exitButton}>
            <Text style={styles.exitText}>查看结算</Text>
          </TouchableOpacity>
        </View>
      </View>

      <View style={styles.timeline}>
        {game?.timeline.map(item => (
          <View key={item.key} style={styles.timelineItem}>
            <View
              style={[
                styles.timelineDot,
                item.status === 'done' && styles.timelineDotDone,
                item.status === 'active' && styles.timelineDotActive,
              ]}
            />
            <Text
              style={[
                styles.timelineText,
                item.status === 'active' && styles.timelineTextActive,
              ]}
            >
              {item.label}
            </Text>
          </View>
        ))}
      </View>

      <View style={styles.playersCard}>
        <FlatList
          data={game?.players || []}
          keyExtractor={item => item.id}
          horizontal
          showsHorizontalScrollIndicator={false}
          ItemSeparatorComponent={() => <View style={{ width: spacing.md }} />}
          renderItem={({ item }) => (
            <View style={styles.playerItem}>
              <View
                style={[
                  styles.playerAvatar,
                  !item.alive && styles.playerAvatarDead,
                ]}
              />
              <Text
                style={[
                  styles.playerName,
                  !item.alive && styles.playerNameDead,
                ]}
              >
                {item.nickname}
              </Text>
              <Text style={styles.playerMeta}>
                {item.role} · {item.isAI ? 'AI 玩家' : '真人玩家'}
              </Text>
            </View>
          )}
        />
      </View>

      <View style={styles.chatCard}>
        <View style={styles.segmentedControl}>
          <TouchableOpacity
            style={[
              styles.segmentedTab,
              activeTab === 'host' && styles.segmentedTabActive,
            ]}
            onPress={() => setActiveTab('host')}
          >
            <Text
              style={[
                styles.segmentedText,
                activeTab === 'host' && styles.segmentedTextActive,
              ]}
            >
              主持播报
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[
              styles.segmentedTab,
              activeTab === 'chat' && styles.segmentedTabActive,
            ]}
            onPress={() => setActiveTab('chat')}
          >
            <Text
              style={[
                styles.segmentedText,
                activeTab === 'chat' && styles.segmentedTextActive,
              ]}
            >
              玩家发言
            </Text>
          </TouchableOpacity>
        </View>

        <ScrollView style={styles.chatList}>
          {activeTab === 'host'
            ? game?.hostLog.map(entry => (
                <View key={entry.id} style={styles.chatBubble}>
                  <Text style={styles.chatFrom}>主持人·AI</Text>
                  <Text style={styles.chatText}>{entry.text}</Text>
                </View>
              ))
            : game?.chat.map(msg => (
                <View key={msg.id} style={styles.chatBubble}>
                  <Text style={styles.chatFrom}>{msg.from}</Text>
                  <Text style={styles.chatText}>{msg.text}</Text>
                </View>
              ))}
        </ScrollView>
      </View>

      <View style={styles.composer}>
        <TextInput
          style={styles.input}
          placeholder="输入你的发言或指令..."
          placeholderTextColor={colors.textSoft}
          value={message}
          onChangeText={setMessage}
        />
        <TouchableOpacity
          style={[
            styles.sendButton,
            !message.trim() && styles.sendButtonDisabled,
          ]}
          onPress={handleSendMessage}
          disabled={!message.trim()}
        >
          <Text style={styles.sendButtonText}>发送</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.quickPhrases}>
        {quickPhrases.map(phrase => (
          <TouchableOpacity
            key={phrase}
            style={styles.quickChip}
            onPress={() => handleQuickSend(phrase)}
          >
            <Text style={styles.quickText}>{phrase}</Text>
          </TouchableOpacity>
        ))}
      </View>

      <View style={styles.actions}>
        <TouchableOpacity
          style={[
            styles.actionButton,
            (game?.actions.canSpeak || game?.actions.canUseSkill) &&
              styles.actionPrimary,
          ]}
          disabled={!game?.actions.canSpeak && !game?.actions.canUseSkill}
        >
          <Text
            style={[
              styles.actionText,
              (game?.actions.canSpeak || game?.actions.canUseSkill) &&
                styles.actionPrimaryText,
            ]}
          >
            {primaryActionLabel}
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[
            styles.actionButton,
            game?.actions.canVote && styles.actionPrimary,
          ]}
          disabled={!game?.actions.canVote}
        >
          <Text
            style={[
              styles.actionText,
              game?.actions.canVote && styles.actionPrimaryText,
            ]}
          >
            发起投票
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={styles.actionButton}
          onPress={advanceGamePhase}
        >
          <Text style={styles.actionText}>主持推进</Text>
        </TouchableOpacity>
      </View>

      {showIdentityCard && currentPlayer && (
        <View style={styles.identityOverlay}>
          <View style={styles.identityCard}>
            <Text style={styles.identityLabel}>我的身份</Text>
            <Text style={styles.identityRole}>{currentPlayer.role}</Text>
            <Text style={styles.identityDesc}>{identityInfo.description}</Text>
            <Text style={styles.identityTip}>{identityInfo.tip}</Text>
            <TouchableOpacity
              style={styles.identityButton}
              onPress={handleCloseIdentity}
            >
              <Text style={styles.identityButtonText}>我已知晓</Text>
            </TouchableOpacity>
          </View>
        </View>
      )}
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
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  phase: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.text,
  },
  phaseMeta: {
    fontSize: 12,
    color: colors.textSoft,
    marginTop: spacing.xs,
  },
  exitButton: {
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
  },
  exitText: {
    fontSize: 13,
    color: colors.textSoft,
  },
  roleBadge: {
    borderRadius: radius.pill,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
  },
  roleBadgeText: {
    fontSize: 12,
    color: colors.primary,
    fontWeight: '600',
  },
  timeline: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: spacing.md,
  },
  timelineItem: {
    flex: 1,
    alignItems: 'center',
  },
  timelineDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: colors.border,
    marginBottom: spacing.xs,
  },
  timelineDotActive: {
    backgroundColor: colors.primary,
  },
  timelineDotDone: {
    backgroundColor: colors.textSoft,
  },
  timelineText: {
    fontSize: 10,
    color: colors.textSoft,
    textAlign: 'center',
  },
  timelineTextActive: {
    color: colors.primary,
  },
  playersCard: {
    backgroundColor: colors.card,
    borderRadius: radius.lg,
    padding: spacing.md,
    marginBottom: spacing.md,
  },
  playerItem: {
    alignItems: 'center',
  },
  playerAvatar: {
    width: 60,
    height: 60,
    borderRadius: radius.lg,
    backgroundColor: colors.backgroundAlt,
    marginBottom: spacing.sm,
  },
  playerAvatarDead: {
    opacity: 0.4,
  },
  playerName: {
    fontSize: 13,
    color: colors.text,
  },
  playerNameDead: {
    textDecorationLine: 'line-through',
    color: colors.textSoft,
  },
  playerMeta: {
    fontSize: 11,
    color: colors.textSoft,
    marginTop: spacing.xs,
  },
  chatCard: {
    flex: 1,
    backgroundColor: colors.cardAlt,
    borderRadius: radius.lg,
    padding: spacing.md,
    marginBottom: spacing.md,
  },
  segmentedControl: {
    flexDirection: 'row',
    backgroundColor: colors.backgroundAlt,
    borderRadius: radius.pill,
    padding: spacing.xs,
    marginBottom: spacing.sm,
  },
  segmentedTab: {
    flex: 1,
    borderRadius: radius.pill,
    paddingVertical: spacing.sm,
    alignItems: 'center',
  },
  segmentedTabActive: {
    backgroundColor: colors.card,
  },
  segmentedText: {
    fontSize: 12,
    color: colors.textSoft,
  },
  segmentedTextActive: {
    color: colors.text,
    fontWeight: '600',
  },
  chatList: {
    flex: 1,
  },
  chatBubble: {
    marginBottom: spacing.sm,
  },
  chatFrom: {
    fontSize: 11,
    color: colors.textSoft,
  },
  chatText: {
    fontSize: 13,
    color: colors.text,
  },
  composer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.card,
    borderRadius: radius.pill,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    marginBottom: spacing.sm,
  },
  input: {
    flex: 1,
    color: colors.text,
    paddingVertical: spacing.sm,
    marginRight: spacing.sm,
  },
  sendButton: {
    borderRadius: radius.pill,
    backgroundColor: colors.primary,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
  },
  sendButtonDisabled: {
    backgroundColor: colors.cardAlt,
  },
  sendButtonText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#000',
  },
  quickPhrases: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
    marginBottom: spacing.sm,
  },
  quickChip: {
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
  },
  quickText: {
    fontSize: 12,
    color: colors.text,
  },
  actions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  actionButton: {
    flex: 1,
    borderRadius: radius.pill,
    paddingVertical: spacing.sm,
    alignItems: 'center',
    backgroundColor: colors.card,
  },
  actionText: {
    fontSize: 13,
    color: colors.textSoft,
  },
  actionPrimary: {
    backgroundColor: colors.primary,
  },
  actionPrimaryText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#000',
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
  placeholderButton: {
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.sm,
  },
  placeholderButtonText: {
    fontSize: 14,
    color: colors.text,
  },
  identityOverlay: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: 'rgba(0,0,0,0.75)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.xl,
  },
  identityCard: {
    backgroundColor: colors.cardAlt,
    borderRadius: radius.lg,
    padding: spacing.xl,
    width: '100%',
  },
  identityLabel: {
    fontSize: 13,
    color: colors.textSoft,
    marginBottom: spacing.xs,
  },
  identityRole: {
    fontSize: 22,
    fontWeight: '800',
    color: colors.text,
    marginBottom: spacing.sm,
  },
  identityDesc: {
    fontSize: 14,
    color: colors.text,
    marginBottom: spacing.sm,
  },
  identityTip: {
    fontSize: 12,
    color: colors.textSoft,
    marginBottom: spacing.lg,
  },
  identityButton: {
    borderRadius: radius.pill,
    backgroundColor: colors.primary,
    paddingVertical: spacing.md,
    alignItems: 'center',
  },
  identityButtonText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#000',
  },
});
