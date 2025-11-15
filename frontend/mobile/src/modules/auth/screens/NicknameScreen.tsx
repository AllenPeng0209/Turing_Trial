import React, { useCallback, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { AuthStackParamList, RootStackParamList } from '@navigation/index';
import { colors, radius, spacing } from '@core/config/theme';
import { useAuth } from '@core/store/AuthContext';
import { LinearGradient } from 'expo-linear-gradient';
import { useNavigation } from '@react-navigation/native';

type Props = NativeStackScreenProps<AuthStackParamList, 'Nickname'>;

export default function NicknameScreen(_: Props) {
  const { loginGuest, loading, error, user } = useAuth();
  const [nickname, setNickname] = useState('');
  const navigation = useNavigation<any>();

  const handleConfirm = useCallback(async () => {
    const trimmed = nickname.trim();
    if (!trimmed) {
      return;
    }
    const success = await loginGuest(trimmed);
    if (success) {
      navigation.reset({
        index: 0,
        routes: [{ name: 'MainTabs' as keyof RootStackParamList }],
      });
    }
  }, [loginGuest, navigation, nickname]);

  const canContinue = nickname.trim().length >= 2 && !loading;

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <View style={styles.inner}>
        <View style={styles.header}>
          <Text style={styles.title}>起一个代号</Text>
          <Text style={styles.subtitle}>
            这是你在「图灵杀」里的身份，将展示给其他玩家和 AI。
          </Text>
        </View>

        <View style={styles.form}>
          <Text style={styles.label}>代号</Text>
          <TextInput
            style={styles.input}
            placeholder="例如：量子观察者"
            placeholderTextColor={colors.textSoft}
            value={nickname}
            onChangeText={setNickname}
            maxLength={16}
          />
          <Text style={styles.counter}>{nickname.trim().length}/16</Text>
        </View>

        <View style={styles.footer}>
          <TouchableOpacity
            disabled={!canContinue}
            onPress={handleConfirm}
            style={[styles.buttonWrapper, !canContinue && styles.buttonDisabled]}
          >
            <LinearGradient
              colors={canContinue ? ['#facc15', '#f97316'] : ['#4b5563', '#4b5563']}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={styles.buttonInner}
            >
              <Text style={styles.buttonText}>
                {loading ? '创建身份中...' : '进入大厅'}
              </Text>
            </LinearGradient>
          </TouchableOpacity>
          {error && <Text style={styles.error}>{error}</Text>}
        </View>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  inner: {
    flex: 1,
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.xxl,
    paddingBottom: spacing.xl,
  },
  header: {
    marginBottom: spacing.xxl,
  },
  title: {
    fontSize: 26,
    fontWeight: '800',
    color: colors.text,
    marginBottom: spacing.md,
  },
  subtitle: {
    fontSize: 14,
    color: colors.textSoft,
    lineHeight: 20,
  },
  form: {
    backgroundColor: colors.card,
    borderRadius: radius.lg,
    padding: spacing.lg,
  },
  label: {
    fontSize: 13,
    color: colors.textSoft,
    marginBottom: spacing.sm,
  },
  input: {
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    fontSize: 16,
    color: colors.text,
    backgroundColor: colors.backgroundAlt,
  },
  counter: {
    marginTop: spacing.sm,
    fontSize: 12,
    color: colors.textSoft,
    textAlign: 'right',
  },
  footer: {
    flex: 1,
    justifyContent: 'flex-end',
    marginTop: spacing.xxl,
  },
  buttonWrapper: {
    borderRadius: radius.pill,
    overflow: 'hidden',
  },
  buttonDisabled: {
    opacity: 0.5,
  },
  buttonInner: {
    paddingVertical: spacing.lg,
    alignItems: 'center',
  },
  buttonText: {
    fontSize: 16,
    fontWeight: '700',
    color: '#000',
  },
  error: {
    marginTop: spacing.sm,
    fontSize: 12,
    color: colors.danger,
    textAlign: 'center',
  },
});
