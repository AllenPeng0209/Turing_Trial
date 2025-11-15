import React, { useCallback } from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { AuthStackParamList } from '@navigation/index';
import { useAuth } from '@core/store/AuthContext';
import { colors, radius, spacing } from '@core/config/theme';

type Props = NativeStackScreenProps<AuthStackParamList, 'Splash'>;

export default function SplashScreen({ navigation }: Props) {
  const { user } = useAuth();

  const handlePress = useCallback(() => {
    if (user) {
      navigation.replace('Nickname');
    } else {
      navigation.navigate('Nickname');
    }
  }, [navigation, user]);

  return (
    <LinearGradient
      colors={['#020617', '#020617', '#0f172a']}
      style={styles.container}
    >
      <View style={styles.logoArea}>
        <Text style={styles.logoText}>turing_trial</Text>
        <Text style={styles.title}>图灵杀 · AI 潜伏局</Text>
        <Text style={styles.subtitle}>随时开一桌，和 AI 一起读心博弈</Text>
      </View>

      <View style={styles.ctaArea}>
        <TouchableOpacity style={styles.mainButton} onPress={handlePress}>
          <LinearGradient
            colors={['#facc15', '#f97316']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.mainButtonInner}
          >
            <Text style={styles.mainButtonText}>点击开始排查 AI</Text>
          </LinearGradient>
        </TouchableOpacity>

        <Text style={styles.tip}>首次进入将为你创建一个临时身份</Text>
      </View>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.xl,
    justifyContent: 'space-between',
  },
  logoArea: {
    marginTop: spacing.xxl,
  },
  logoText: {
    fontSize: 18,
    fontWeight: '700',
    color: colors.primary,
    letterSpacing: 2,
  },
  title: {
    marginTop: spacing.md,
    fontSize: 28,
    fontWeight: '800',
    color: colors.text,
  },
  subtitle: {
    marginTop: spacing.md,
    fontSize: 14,
    color: colors.textSoft,
    lineHeight: 20,
  },
  ctaArea: {
    marginBottom: spacing.xl,
  },
  mainButton: {
    borderRadius: radius.pill,
    overflow: 'hidden',
  },
  mainButtonInner: {
    paddingVertical: spacing.lg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  mainButtonText: {
    fontSize: 16,
    fontWeight: '700',
    color: '#000',
  },
  tip: {
    marginTop: spacing.md,
    fontSize: 12,
    color: colors.textSoft,
    textAlign: 'center',
  },
});

