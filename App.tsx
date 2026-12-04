import AsyncStorage from '@react-native-async-storage/async-storage';
import { StatusBar } from 'expo-status-bar';
import React, { useEffect, useMemo, useState } from 'react';
import { Pressable, SafeAreaView, ScrollView, StyleSheet, Text, View } from 'react-native';
import { AddPiece } from './src/AddPiece';
import { AURAS, buildAuraOutfit, type Aura } from './src/aura';
import { Avatar, GarmentThumb } from './src/Avatar';
import { SEED_CLOSET } from './src/seed';
import { colors, serif } from './src/theme';
import type { Category, Garment, Outfit } from './src/types';

const STORE_KEY = 'pocket-closet.user-items.v1';
const TABS: { key: Category | 'all'; label: string }[] = [
  { key: 'all', label: 'tout' }, { key: 'top', label: 'tops' }, { key: 'bottom', label: 'bottoms' },
  { key: 'dress', label: 'dresses' }, { key: 'shoes', label: 'shoes' }, { key: 'accessory', label: 'bows & hats' },
];

export default function App() {
  const [userItems, setUserItems] = useState<Garment[]>([]);
  const [outfit, setOutfit] = useState<Outfit>({ top: 's1', bottom: 's6', shoes: 's12', accessory: 's14' });
  const [tab, setTab] = useState<Category | 'all'>('all');
  const [aura, setAura] = useState<Aura>();
  const [showAuras, setShowAuras] = useState(false);
  const [adding, setAdding] = useState(false);

  useEffect(() => {
    AsyncStorage.getItem(STORE_KEY).then((raw) => raw && setUserItems(JSON.parse(raw))).catch(() => {});
  }, []);
  const saveUserItems = (items: Garment[]) => {
    setUserItems(items);
    AsyncStorage.setItem(STORE_KEY, JSON.stringify(items)).catch(() => {});
  };

  const closet = useMemo(() => [...userItems, ...SEED_CLOSET], [userItems]);
  const worn = Object.values(outfit).map((id) => closet.find((g) => g.id === id)).filter(Boolean) as Garment[];
  const shown = tab === 'all' ? closet : closet.filter((g) => g.category === tab);

  const toggle = (g: Garment) => {
    setAura(undefined);
    setOutfit((o) => {
      const next = { ...o };
      if (next[g.category] === g.id) { delete next[g.category]; return next; }
      next[g.category] = g.id;
      if (g.category === 'dress') { delete next.top; delete next.bottom; }
      if (g.category === 'top' || g.category === 'bottom') delete next.dress;
      return next;
    });
  };

  const applyAura = (a: Aura) => {
    setAura(a);
    setShowAuras(false);
    setOutfit(buildAuraOutfit(closet, a));
  };

  return (
    <SafeAreaView style={s.root}>
      <StatusBar style="dark" />
      <ScrollView contentContainerStyle={s.scroll}>
        <Text style={s.brand}>Pocket Closet</Text>
        <Text style={s.tagline}>~ ma petite penderie ♡ ~</Text>

        <View style={[s.stage, aura && { backgroundColor: aura.bg }]}>
          <Text style={s.bowL}>🎀</Text><Text style={s.bowR}>🎀</Text>
          <Avatar worn={worn} size={200} />
          {aura ? (
            <View style={s.auraTag}>
              <Text style={s.auraName}>{aura.emoji} {aura.name}</Text>
              <Text style={s.auraBlurb}>{aura.blurb}</Text>
            </View>
          ) : (
            <Text style={s.auraBlurb}>tap a piece to try it on</Text>
          )}
        </View>

        <View style={s.actions}>
          <Pressable style={s.auraBtn} onPress={() => setShowAuras((v) => !v)}>
            <Text style={s.auraBtnText}>✨ aura</Text>
          </Pressable>
          {aura && (
            <Pressable style={s.softBtn} onPress={() => applyAura(aura)}>
              <Text style={s.softBtnText}>↻ again</Text>
            </Pressable>
          )}
          <Pressable style={s.softBtn} onPress={() => setAdding(true)}>
            <Text style={s.softBtnText}>＋ add a piece</Text>
          </Pressable>
        </View>

        {showAuras && (
          <View style={s.auraGrid}>
            {AURAS.map((a) => (
              <Pressable key={a.id} style={[s.auraCard, { backgroundColor: a.bg }]} onPress={() => applyAura(a)}>
                <Text style={s.auraCardTitle}>{a.emoji} {a.name}</Text>
                <View style={s.dots}>{a.palette.map((p) => <View key={p} style={[s.dot, { backgroundColor: p }]} />)}</View>
              </Pressable>
            ))}
            <Pressable style={[s.auraCard, { backgroundColor: '#fff' }]} onPress={() => applyAura(AURAS[Math.floor(Math.random() * AURAS.length)])}>
              <Text style={s.auraCardTitle}>🔮 surprise me</Text>
            </Pressable>
          </View>
        )}

        <View style={s.tabs}>
          {TABS.map((t) => (
            <Pressable key={t.key} onPress={() => setTab(t.key)} style={[s.tab, tab === t.key && s.tabOn]}>
              <Text style={[s.tabText, tab === t.key && s.tabTextOn]}>{t.label}</Text>
            </Pressable>
          ))}
        </View>

        <View style={s.grid}>
          {shown.map((g) => {
            const on = outfit[g.category] === g.id;
            const mine = g.id.startsWith('u');
            return (
              <Pressable key={g.id} onPress={() => toggle(g)}
                onLongPress={() => mine && saveUserItems(userItems.filter((u) => u.id !== g.id))}
                style={[s.card, on && s.cardOn]}>
                <GarmentThumb g={g} size={70} />
                <Text numberOfLines={1} style={s.cardName}>{g.name}</Text>
                {mine && <Text style={s.mine}>yours ♡</Text>}
              </Pressable>
            );
          })}
        </View>
        <Text style={s.footer}>{closet.length} pieces · long-press your own pieces to remove them</Text>
      </ScrollView>

      <AddPiece visible={adding} onClose={() => setAdding(false)}
        onSave={(g) => { saveUserItems([g, ...userItems]); toggle(g); }} />
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.cream },
  scroll: { padding: 18, alignItems: 'center', maxWidth: 560, width: '100%', alignSelf: 'center' },
  brand: { fontFamily: serif, fontSize: 34, color: colors.roseDeep, fontStyle: 'italic', marginTop: 8 },
  tagline: { fontFamily: serif, color: colors.inkSoft, marginBottom: 14 },
  stage: { width: '100%', alignItems: 'center', backgroundColor: colors.blush, borderRadius: 32, paddingVertical: 16, borderWidth: 3, borderColor: '#fff', shadowColor: colors.rose, shadowOpacity: 0.35, shadowRadius: 16, shadowOffset: { width: 0, height: 6 } },
  bowL: { position: 'absolute', top: 10, left: 14, fontSize: 26 },
  bowR: { position: 'absolute', top: 10, right: 14, fontSize: 26 },
  auraTag: { alignItems: 'center', marginTop: 4 },
  auraName: { fontFamily: serif, fontSize: 20, color: colors.ink, fontStyle: 'italic' },
  auraBlurb: { color: colors.inkSoft, fontSize: 13, marginTop: 2 },
  actions: { flexDirection: 'row', gap: 10, marginTop: 16, flexWrap: 'wrap', justifyContent: 'center' },
  auraBtn: { backgroundColor: colors.roseDeep, paddingHorizontal: 26, paddingVertical: 12, borderRadius: 999 },
  auraBtnText: { color: '#fff', fontWeight: '700', fontSize: 16, letterSpacing: 1 },
  softBtn: { backgroundColor: '#fff', paddingHorizontal: 18, paddingVertical: 12, borderRadius: 999, borderWidth: 2, borderColor: colors.blush },
  softBtnText: { color: colors.ink, fontWeight: '600' },
  auraGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginTop: 14, justifyContent: 'center' },
  auraCard: { width: 158, padding: 12, borderRadius: 18, borderWidth: 2, borderColor: '#fff' },
  auraCardTitle: { fontFamily: serif, color: colors.ink, fontSize: 14 },
  dots: { flexDirection: 'row', gap: 4, marginTop: 6 },
  dot: { width: 14, height: 14, borderRadius: 7, borderWidth: 1, borderColor: '#0001' },
  tabs: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 20, justifyContent: 'center' },
  tab: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 999 },
  tabOn: { backgroundColor: colors.blush },
  tabText: { color: colors.inkSoft, fontFamily: serif },
  tabTextOn: { color: colors.ink, fontWeight: '700' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginTop: 12, justifyContent: 'center' },
  card: { width: 100, alignItems: 'center', backgroundColor: '#fff', borderRadius: 18, padding: 8, borderWidth: 2, borderColor: '#F3E3E7' },
  cardOn: { borderColor: colors.roseDeep, backgroundColor: '#FFF0F3' },
  cardName: { fontSize: 11, color: colors.ink, marginTop: 4, maxWidth: 90 },
  mine: { fontSize: 10, color: colors.roseDeep },
  footer: { color: colors.inkSoft, fontSize: 11, marginTop: 16, marginBottom: 30 },
});
