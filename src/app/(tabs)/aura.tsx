import React, { useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { aiEnabled, moodToAura } from '../../lib/ai';
import { auraFromText } from '../../lib/mood';
import { Screen, Stage, ui } from '../../components/ui';
import { AURAS } from '../../aura';
import { useCloset, useCurrentAura } from '../../store';
import { colors, serif } from '../../theme';

export default function AuraScreen() {
  const { auraId, wearAura } = useCloset();
  const aura = useCurrentAura();
  const [mood, setMood] = useState('');
  const [thinking, setThinking] = useState(false);

  const styleMood = async () => {
    const text = mood.trim();
    if (!text) return;
    setThinking(true);
    try {
      const ai = await moodToAura(text);
      wearAura(ai ? { ...ai, id: `mood:${text.toLowerCase()}` } : auraFromText(text));
    } finally {
      setThinking(false);
    }
  };

  return (
    <Screen title="Aura" subtitle="pick a mood, we'll dress you from your closet">
      <Stage bg={aura?.bg} size={170}>
        {aura ? (
          <View style={{ alignItems: 'center' }}>
            <Text style={s.name}>{aura.emoji} {aura.name}</Text>
            <Text style={s.blurb}>{aura.blurb}</Text>
          </View>
        ) : (
          <Text style={s.blurb}>choose an aura below ✨</Text>
        )}
      </Stage>

      <View style={s.moodRow}>
        <TextInput style={s.moodInput} value={mood} onChangeText={setMood} onSubmitEditing={styleMood} returnKeyType="go"
          placeholder="describe your mood… e.g. first date in the rain" placeholderTextColor={colors.inkSoft} maxLength={120} />
        <Pressable style={[ui.primary, s.moodBtn]} onPress={styleMood} disabled={thinking} accessibilityLabel="style my mood">
          {thinking ? <ActivityIndicator color="#fff" /> : <Text style={ui.primaryText}>✨</Text>}
        </Pressable>
      </View>
      {aiEnabled && <Text style={s.aiNote}>moods are read by your AI stylist</Text>}

      <View style={[ui.row, { marginTop: 14 }]}>
        <Pressable style={ui.soft} onPress={() => wearAura(AURAS[Math.floor(Math.random() * AURAS.length)].id)}>
          <Text style={ui.softText}>🔮 surprise me</Text>
        </Pressable>
        {aura && (
          <Pressable style={ui.soft} onPress={() => wearAura(aura.id)}>
            <Text style={ui.softText}>↻ another look</Text>
          </Pressable>
        )}
      </View>

      <View style={s.list}>
        {AURAS.map((a) => (
          <Pressable key={a.id} onPress={() => wearAura(a.id)}
            style={[s.card, { backgroundColor: a.bg }, a.id === auraId && s.cardOn]}>
            <Text style={s.cardTitle}>{a.emoji} {a.name}</Text>
            <Text style={s.cardBlurb}>{a.blurb}</Text>
            <View style={s.dots}>{a.palette.map((p) => <View key={p} style={[s.dot, { backgroundColor: p }]} />)}</View>
          </Pressable>
        ))}
      </View>
    </Screen>
  );
}

const s = StyleSheet.create({
  moodRow: { flexDirection: 'row', width: '100%', gap: 8, marginTop: 16, alignItems: 'center' },
  moodInput: { flex: 1, borderWidth: 1.5, borderColor: colors.blush, borderRadius: 999, paddingHorizontal: 16, paddingVertical: 12, backgroundColor: '#fff', color: colors.ink, fontSize: 16 },
  moodBtn: { paddingHorizontal: 18, minWidth: 56, alignItems: 'center' },
  aiNote: { color: colors.inkSoft, fontSize: 11, marginTop: 6 },
  name: { fontFamily: serif, fontSize: 20, color: colors.ink, fontStyle: 'italic' },
  blurb: { color: colors.inkSoft, fontSize: 13, marginTop: 2, textAlign: 'center' },
  list: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginTop: 18, justifyContent: 'center', marginBottom: 30 },
  card: { width: 165, padding: 14, borderRadius: 20, borderWidth: 2, borderColor: '#fff' },
  cardOn: { borderColor: colors.roseDeep },
  cardTitle: { fontFamily: serif, color: colors.ink, fontSize: 15 },
  cardBlurb: { color: colors.inkSoft, fontSize: 12, marginTop: 4 },
  dots: { flexDirection: 'row', gap: 4, marginTop: 8 },
  dot: { width: 16, height: 16, borderRadius: 8, borderWidth: 1, borderColor: '#0001' },
});
