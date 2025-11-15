import React from 'react';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import RootNavigator from '@navigation/index';
import { AuthProvider } from '@core/store/AuthContext';
import { GameProvider } from '@core/store/GameContext';

export default function App() {
  return (
    <SafeAreaProvider>
      <AuthProvider>
        <GameProvider>
          <StatusBar style="light" />
          <RootNavigator />
        </GameProvider>
      </AuthProvider>
    </SafeAreaProvider>
  );
}
