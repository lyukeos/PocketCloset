import { Tabs } from 'expo-router/tabs';
import React from 'react';
import { BowIcon, HangerIcon, SparkleIcon } from '../../components/icons';
import { colors, serif } from '../../theme';

export default function TabsLayout() {
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.roseDeep,
        tabBarInactiveTintColor: colors.inkSoft,
        tabBarStyle: { backgroundColor: '#FFFDFB', borderTopColor: colors.blush, borderTopWidth: 2, height: 64, paddingTop: 6 },
        tabBarLabelStyle: { fontFamily: serif, fontSize: 12 },
        sceneStyle: { backgroundColor: colors.cream },
      }}>
      <Tabs.Screen name="index" options={{ title: 'Penderie', tabBarIcon: ({ color }) => <HangerIcon color={String(color)} /> }} />
      <Tabs.Screen name="aura" options={{ title: 'Aura', tabBarIcon: ({ color }) => <SparkleIcon color={String(color)} /> }} />
      <Tabs.Screen name="me" options={{ title: 'Moi', tabBarIcon: ({ color }) => <BowIcon color={String(color)} /> }} />
    </Tabs>
  );
}
