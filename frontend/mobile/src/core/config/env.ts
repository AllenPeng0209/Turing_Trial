import Constants from 'expo-constants';

const expoConfig = Constants.expoConfig || Constants.manifest;

const apiBase =
  expoConfig?.extra?.apiBaseUrl ||
  process.env.EXPO_PUBLIC_API_BASE_URL ||
  'http://localhost:4000';

const defaultWsBase = apiBase.replace(/^http/i, match =>
  match.toLowerCase() === 'https' ? 'wss' : 'ws',
);

const wsBase =
  expoConfig?.extra?.wsBaseUrl ||
  process.env.EXPO_PUBLIC_WS_BASE_URL ||
  `${defaultWsBase.replace(/\/$/, '')}/v1/ws`;

export const env = {
  apiBaseUrl: apiBase.replace(/\/$/, ''),
  wsBaseUrl: wsBase,
};
