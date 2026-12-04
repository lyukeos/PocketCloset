import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import React, { useEffect } from 'react';
import { startSync } from '../lib/sync';
import { colors, serif } from '../theme';

export default function RootLayout() {
  useEffect(() => startSync(), []);
  return (
    <>
      <StatusBar style="dark" />
      <Stack
        screenOptions={{
          contentStyle: { backgroundColor: colors.cream },
          headerStyle: { backgroundColor: colors.cream },
          headerTintColor: colors.roseDeep,
          headerTitleStyle: { fontFamily: serif, color: colors.ink },
          headerShadowVisible: false,
        }}>
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="add" options={{ presentation: 'modal', title: '' }} />
        <Stack.Screen name="account" options={{ presentation: 'modal', title: '' }} />
      </Stack>
    </>
  );
}
