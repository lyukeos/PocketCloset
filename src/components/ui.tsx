import React from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View, type ViewStyle } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useCloset, useClosetItems } from '../store';
import { colors, serif } from '../theme';
import type { Garment } from '../types';
import { Avatar } from './Avatar';

export function Screen({ title, subtitle, children }: { title: string; subtitle?: string; children: React.ReactNode }) {
  return (
    <SafeAreaView style={ui.root} edges={['top']}>
      <ScrollView contentContainerStyle={ui.scroll}>
        <Text style={ui.brand}>{title}</Text>
        {subtitle && <Text style={ui.tagline}>{subtitle}</Text>}
        {children}
      </ScrollView>
    </SafeAreaView>
  );
}

/** The vanity "stage" that shows the dressed avatar. */
export function Stage({ bg, size = 200, children, style }: { bg?: string; size?: number; children?: React.ReactNode; style?: ViewStyle }) {
  const items = useClosetItems();
  const outfit = useCloset((s) => s.outfit);
  const look = useCloset((s) => s.look);
  const worn = Object.values(outfit).map((id) => items.find((g) => g.id === id)).filter(Boolean) as Garment[];
  return (
    <View style={[ui.stage, bg ? { backgroundColor: bg } : null, style]}>
      <Text style={[ui.bow, { left: 14 }]}>🎀</Text>
      <Text style={[ui.bow, { right: 14 }]}>🎀</Text>
      <Avatar worn={worn} look={look} size={size} />
      {children}
    </View>
  );
}

export function Chip({ label, on, onPress }: { label: string; on?: boolean; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} style={[ui.chip, on && ui.chipOn]} accessibilityState={{ selected: !!on }}>
      <Text style={[ui.chipText, on && ui.chipTextOn]}>{label}</Text>
    </Pressable>
  );
}

export function Swatch({ color, on, onPress }: { color: string; on?: boolean; onPress: () => void }) {
  return <Pressable onPress={onPress} style={[ui.swatch, { backgroundColor: color }, on && ui.swatchOn]} accessibilityLabel={color} />;
}

export const ui = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.cream },
  scroll: { padding: 18, alignItems: 'center', maxWidth: 560, width: '100%', alignSelf: 'center' },
  brand: { fontFamily: serif, fontSize: 32, color: colors.roseDeep, fontStyle: 'italic', marginTop: 4 },
  tagline: { fontFamily: serif, color: colors.inkSoft, marginBottom: 14 },
  stage: { width: '100%', alignItems: 'center', backgroundColor: colors.blush, borderRadius: 32, paddingVertical: 16, borderWidth: 3, borderColor: '#fff', shadowColor: colors.rose, shadowOpacity: 0.35, shadowRadius: 16, shadowOffset: { width: 0, height: 6 } },
  bow: { position: 'absolute', top: 10, fontSize: 24 },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, justifyContent: 'center' },
  label: { color: colors.ink, fontFamily: serif, fontSize: 15, marginTop: 18, marginBottom: 8, alignSelf: 'flex-start' },
  chip: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 999, backgroundColor: '#fff', borderWidth: 1.5, borderColor: colors.blush },
  chipOn: { backgroundColor: colors.rose, borderColor: colors.roseDeep },
  chipText: { color: colors.ink, fontSize: 14 },
  chipTextOn: { color: '#fff', fontWeight: '600' },
  swatch: { width: 34, height: 34, borderRadius: 17, borderWidth: 1.5, borderColor: '#E9D5DA' },
  swatchOn: { borderWidth: 3, borderColor: colors.roseDeep },
  primary: { backgroundColor: colors.roseDeep, paddingHorizontal: 26, paddingVertical: 12, borderRadius: 999 },
  primaryText: { color: '#fff', fontWeight: '700', fontSize: 16, letterSpacing: 0.5 },
  soft: { backgroundColor: '#fff', paddingHorizontal: 18, paddingVertical: 12, borderRadius: 999, borderWidth: 2, borderColor: colors.blush },
  softText: { color: colors.ink, fontWeight: '600' },
});
