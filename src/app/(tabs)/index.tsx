import { router } from 'expo-router';
import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { GarmentThumb } from '../../components/Avatar';
import { Chip, Screen, Stage, ui } from '../../components/ui';
import { AURAS } from '../../aura';
import { useCloset, useClosetItems } from '../../store';
import { colors, serif } from '../../theme';
import type { Category } from '../../types';

const TABS: { key: Category | 'all'; label: string }[] = [
  { key: 'all', label: 'tout' }, { key: 'top', label: 'tops' }, { key: 'bottom', label: 'bottoms' },
  { key: 'dress', label: 'dresses' }, { key: 'shoes', label: 'shoes' }, { key: 'accessory', label: 'bows & bijoux' },
];

export default function ClosetScreen() {
  const items = useClosetItems();
  const { outfit, toggle, removeItem, auraId } = useCloset();
  const [tab, setTab] = useState<Category | 'all'>('all');
  const aura = AURAS.find((a) => a.id === auraId);
  const shown = tab === 'all' ? items : items.filter((g) => g.category === tab);

  return (
    <Screen title="Pocket Closet" subtitle="~ ma petite penderie ♡ ~">
      <Stage bg={aura?.bg}>
        <Text style={s.hint}>{aura ? `${aura.emoji} ${aura.name}` : 'tap a piece to try it on'}</Text>
      </Stage>

      <View style={[ui.row, { marginTop: 16 }]}>
        <Pressable style={ui.primary} onPress={() => router.push('/add')}>
          <Text style={ui.primaryText}>＋ add a piece</Text>
        </Pressable>
      </View>

      <View style={[ui.row, { marginTop: 18, gap: 6 }]}>
        {TABS.map((t) => <Chip key={t.key} label={t.label} on={tab === t.key} onPress={() => setTab(t.key)} />)}
      </View>

      <View style={s.grid}>
        {shown.map((g) => {
          const on = outfit[g.category] === g.id;
          const mine = g.id.startsWith('u');
          return (
            <Pressable key={g.id} onPress={() => toggle(g)} onLongPress={() => mine && removeItem(g.id)}
              style={[s.card, on && s.cardOn]} accessibilityLabel={g.name} accessibilityState={{ selected: on }}>
              <GarmentThumb g={g} size={70} />
              <Text numberOfLines={1} style={s.cardName}>{g.name}</Text>
              {mine && <Text style={s.mine}>yours ♡</Text>}
            </Pressable>
          );
        })}
      </View>
      <Text style={s.footer}>{items.length} pieces · long-press your own pieces to remove them</Text>
    </Screen>
  );
}

const s = StyleSheet.create({
  hint: { color: colors.inkSoft, fontFamily: serif, fontSize: 15, marginTop: 4 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginTop: 14, justifyContent: 'center' },
  card: { width: 100, alignItems: 'center', backgroundColor: '#fff', borderRadius: 18, padding: 8, borderWidth: 2, borderColor: '#F3E3E7' },
  cardOn: { borderColor: colors.roseDeep, backgroundColor: '#FFF0F3' },
  cardName: { fontSize: 11, color: colors.ink, marginTop: 4, maxWidth: 90 },
  mine: { fontSize: 10, color: colors.roseDeep },
  footer: { color: colors.inkSoft, fontSize: 11, marginTop: 16, marginBottom: 30 },
});
