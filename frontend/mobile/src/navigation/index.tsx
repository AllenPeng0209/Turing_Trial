import React from 'react';
import {
  NavigationContainer,
  DefaultTheme,
} from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { colors } from '@core/config/theme';
import SplashScreen from '@modules/auth/screens/SplashScreen';
import NicknameScreen from '@modules/auth/screens/NicknameScreen';
import LobbyScreen from '@modules/lobby/screens/LobbyScreen';
import RoomScreen from '@modules/room/screens/RoomScreen';
import GameScreen from '@modules/game/screens/GameScreen';
import ProfileScreen from '@modules/profile/screens/ProfileScreen';
import { useAuth } from '@core/store/AuthContext';
import { Text } from 'react-native';
import ResultScreen from '@modules/game/screens/ResultScreen';

export type RootStackParamList = {
  AuthStack: undefined;
  MainTabs: undefined;
  Room: undefined;
  Game: undefined;
  Result: undefined;
};

export type AuthStackParamList = {
  Splash: undefined;
  Nickname: undefined;
};

export type MainTabParamList = {
  Lobby: undefined;
  Profile: undefined;
};

const RootStack = createNativeStackNavigator<RootStackParamList>();
const AuthStack = createNativeStackNavigator<AuthStackParamList>();
const Tab = createBottomTabNavigator<MainTabParamList>();

function AuthStackNavigator() {
  return (
    <AuthStack.Navigator
      screenOptions={{
        headerShown: false,
      }}
    >
      <AuthStack.Screen name="Splash" component={SplashScreen} />
      <AuthStack.Screen name="Nickname" component={NicknameScreen} />
    </AuthStack.Navigator>
  );
}

function MainTabsNavigator() {
  return (
    <Tab.Navigator
      screenOptions={{
        headerShown: false,
        tabBarStyle: {
          backgroundColor: colors.backgroundAlt,
          borderTopColor: colors.border,
        },
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.textSoft,
      }}
    >
      <Tab.Screen
        name="Lobby"
        component={LobbyScreen}
        options={{
          title: '大厅',
          tabBarLabel: ({ color }) => (
            <Text style={{ color, fontSize: 12 }}>大厅</Text>
          ),
        }}
      />
      <Tab.Screen
        name="Profile"
        component={ProfileScreen}
        options={{
          title: '档案',
          tabBarLabel: ({ color }) => (
            <Text style={{ color, fontSize: 12 }}>档案</Text>
          ),
        }}
      />
    </Tab.Navigator>
  );
}

function RootNavigatorInner() {
  const { user } = useAuth();

  return (
    <RootStack.Navigator
      initialRouteName={user ? 'MainTabs' : 'AuthStack'}
      screenOptions={{
        headerShown: false,
      }}
    >
      {!user && (
        <RootStack.Screen name="AuthStack" component={AuthStackNavigator} />
      )}
      <RootStack.Screen name="MainTabs" component={MainTabsNavigator} />
      <RootStack.Screen name="Room" component={RoomScreen} />
      <RootStack.Screen name="Game" component={GameScreen} />
      <RootStack.Screen name="Result" component={ResultScreen} />
    </RootStack.Navigator>
  );
}

export default function RootNavigator() {
  const navTheme = {
    ...DefaultTheme,
    colors: {
      ...DefaultTheme.colors,
      background: colors.background,
      card: colors.backgroundAlt,
      text: colors.text,
      border: colors.border,
      primary: colors.primary,
    },
  };

  return (
    <NavigationContainer theme={navTheme}>
      <RootNavigatorInner />
    </NavigationContainer>
  );
}
