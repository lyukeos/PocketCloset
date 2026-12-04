import { router } from 'expo-router';
import React from 'react';
import { Pressable, Text, View } from 'react-native';
import { useSync } from '../../lib/sync';
import { HAIR_COLORS, SKIN_TONES } from '../../components/Avatar';
import { Chip, Screen, Stage, Swatch, ui } from '../../components/ui';
import { useCloset } from '../../store';
import type { HairStyle } from '../../types';

const STYLES: { key: HairStyle; label: string }[] = [
  { key: 'long', label: 'long & soft' }, { key: 'bob', label: 'parisian bob' }, { key: 'pigtails', label: 'ribbon pigtails' },
];

export default function MeScreen() {
  const { look, setLook } = useCloset();
  const { status, email } = useSync();
  const syncLabel = status === 'off' ? 'cloud sync is off' : email ? `☁️ synced as ${email}` : '☁️ sign in to sync your closet';
  return (
    <Screen title="Moi" subtitle="make your little doll look like you">
      <Stage size={170} />
      <Text style={ui.label}>hairstyle</Text>
      <View style={ui.row}>
        {STYLES.map((s) => <Chip key={s.key} label={s.label} on={look.hair === s.key} onPress={() => setLook({ hair: s.key })} />)}
      </View>
      <Text style={ui.label}>hair colour</Text>
      <View style={ui.row}>
        {HAIR_COLORS.map((c) => <Swatch key={c} color={c} on={look.hairColor === c} onPress={() => setLook({ hairColor: c })} />)}
      </View>
      <Text style={ui.label}>skin tone</Text>
      <View style={ui.row}>
        {SKIN_TONES.map((c) => <Swatch key={c} color={c} on={look.skin === c} onPress={() => setLook({ skin: c })} />)}
      </View>
      <Pressable style={[ui.soft, { marginTop: 24, marginBottom: 30 }]} onPress={() => router.push('/account')}>
        <Text style={ui.softText}>{syncLabel}</Text>
      </Pressable>
    </Screen>
  );
}
