import React, {
  createContext,
  useContext,
  useMemo,
  useState,
  ReactNode,
  useCallback,
} from 'react';
import { Platform } from 'react-native';
import Constants from 'expo-constants';
import { loginAsGuest } from '@core/api/auth';

export type User = {
  id: string;
  nickname: string;
};

type AuthContextValue = {
  user: User | null;
  token: string | null;
  loading: boolean;
  error: string | null;
  loginGuest: (nickname: string) => Promise<boolean>;
  logout: () => void;
};

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

type Props = {
  children: ReactNode;
};

function resolveDeviceId() {
  if (Constants.deviceId) {
    return Constants.deviceId;
  }
  return `${Platform.OS}-guest`;
}

export function AuthProvider({ children }: Props) {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loginGuest = useCallback(async (nickname: string) => {
    const trimmed = nickname.trim();
    if (!trimmed) {
      setError('请输入有效的代号');
      return false;
    }
    setLoading(true);
    setError(null);
    try {
      const response = await loginAsGuest({
        nickname: trimmed,
        deviceId: resolveDeviceId(),
        platform: Platform.OS,
        appVersion: Constants.expoConfig?.version || '0.0.0',
      });
      setUser({
        id: response.user_id,
        nickname: response.nickname || trimmed,
      });
      setToken(response.access_token);
      return true;
    } catch (err) {
      setError(err instanceof Error ? err.message : '游客登录失败');
      return false;
    } finally {
      setLoading(false);
    }
  }, []);

  const logout = useCallback(() => {
    setUser(null);
    setToken(null);
  }, []);

  const value = useMemo(
    () => ({
      user,
      token,
      loading,
      error,
      loginGuest,
      logout,
    }),
    [user, token, loading, error, loginGuest, logout],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return ctx;
}
