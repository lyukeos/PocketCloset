import * as ImagePicker from 'expo-image-picker';
import React, { useState } from 'react';
import { ActivityIndicator, Image, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { GarmentThumb } from './Avatar';
import { aiEnabled, tagGarment } from '../lib/ai';
import { analyzePhoto } from '../pipeline';
import { colors, serif } from '../theme';
import { SHAPES, type Category, type Garment, type Pattern, type Vibe } from '../types';

const CATEGORIES: Category[] = ['top', 'bottom', 'dress', 'shoes', 'accessory'];
const PATTERNS: Pattern[] = ['solid', 'stripes', 'gingham', 'polka', 'lace'];
const VIBES: Vibe[] = ['romantic', 'cozy', 'chic', 'playful', 'moody', 'fresh'];
const SWATCHES = ['#FFFFFF', '#F3E6D3', '#F4A7B9', '#E8A3B4', '#C9B4EA', '#AFC4D8', '#9DBF8E', '#C8A27A', '#7A1F2E', '#3E4A61', '#2B2326'];

function Chips<T extends string>({ items, value, onChange }: { items: T[]; value: T | T[]; onChange: (v: T) => void }) {
  return (
    <View style={s.chipRow}>
      {items.map((it) => {
        const on = Array.isArray(value) ? value.includes(it) : value === it;
        return (
          <Pressable key={it} onPress={() => onChange(it)} style={[s.chip, on && s.chipOn]}>
            <Text style={[s.chipText, on && s.chipTextOn]}>{it}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

export function AddPiece({ onClose, onSave }: { onClose: () => void; onSave: (g: Garment) => void }) {
  const [photo, setPhoto] = useState<string>();
  const [cutout, setCutout] = useState<string>();
  const [busy, setBusy] = useState(false);
  const [name, setName] = useState('');
  const [category, setCategory] = useState<Category>('top');
  const [shape, setShape] = useState(SHAPES.top[0]);
  const [color, setColor] = useState('#F4A7B9');
  const [pattern, setPattern] = useState<Pattern>('solid');
  const [vibes, setVibes] = useState<Vibe[]>(['romantic']);
  const [accent, setAccent] = useState<string>();
  const [guess, setGuess] = useState<string>();

  const reset = () => {
    setPhoto(undefined); setCutout(undefined); setName(''); setCategory('top'); setShape(SHAPES.top[0]);
    setColor('#F4A7B9'); setPattern('solid'); setVibes(['romantic']); setAccent(undefined); setGuess(undefined);
  };

  const pickPhoto = async () => {
    const res = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 0.6, base64: aiEnabled });
    if (res.canceled || !res.assets?.[0]) return;
    const asset = res.assets[0];
    const uri = asset.uri;
    setPhoto(uri);
    setBusy(true);
    try {
      const a = await analyzePhoto(uri);
      if (a) {
        setCutout(a.cutoutUri);
        setColor(a.color);
        setAccent(a.accent);
        setPattern(a.pattern);
        setCategory(a.category);
        setShape(a.shape);
        setVibes(a.vibes);
        setName((n) => n || a.name);
        setGuess(`looks like: ${a.name.toLowerCase()}`);
      } else {
        setGuess(undefined);
      }
      // optional: Claude tags the photo (signed-in users, when the Edge Function is deployed)
      const b64 = a?.jpegBase64 ?? asset.base64 ?? undefined;
      const t = b64 ? await tagGarment(b64, a?.jpegBase64 ? 'image/jpeg' : asset.mimeType ?? 'image/jpeg') : null;
      if (t) {
        setCategory(t.category); setShape(t.shape); setColor(t.color); setAccent(t.accent ?? undefined);
        setPattern(t.pattern); setVibes(t.vibes); setName((n) => (n && n !== a?.name ? n : t.name));
        setGuess(`✨ stylist says: ${t.name.toLowerCase()}`);
      }
    } finally {
      setBusy(false);
    }
  };

  const draft: Garment = {
    id: 'draft', name: name || 'New piece', category, shape, color, pattern, vibes, photoUri: cutout ?? photo,
    accent: pattern === 'solid' || pattern === 'lace' ? undefined : accent,
  };

  return (
    <View style={s.sheet}>
          <ScrollView contentContainerStyle={{ padding: 20, maxWidth: 520, width: '100%', alignSelf: 'center' }}>
            <Text style={s.title}>Ajouter une pièce ♡</Text>
            <View style={s.previewRow}>
              <Pressable onPress={pickPhoto} style={s.photoBox}>
                {busy ? <ActivityIndicator color={colors.roseDeep} /> :
                  photo ? <Image source={{ uri: cutout ?? photo }} style={s.photo} resizeMode="contain" /> :
                  <Text style={s.photoHint}>tap to upload{'\n'}a photo</Text>}
              </Pressable>
              <Text style={s.arrow}>→</Text>
              <View style={s.photoBox}><GarmentThumb g={draft} size={110} /></View>
            </View>
            {guess && <Text style={s.guess}>{guess.startsWith('✨') ? guess : `✨ ${guess}`}</Text>}
            <Text style={s.small}>
              Your photo's background is removed and its main colour is pulled out, then it's tailored onto a chibi pattern. Tweak anything below.
            </Text>

            <Text style={s.label}>name</Text>
            <TextInput value={name} onChangeText={setName} placeholder="e.g. Strawberry cardigan" style={s.input} placeholderTextColor={colors.inkSoft} />
            <Text style={s.label}>category</Text>
            <Chips items={CATEGORIES} value={category} onChange={(c) => { setCategory(c); setShape(SHAPES[c][0]); }} />
            <Text style={s.label}>silhouette</Text>
            <Chips items={SHAPES[category]} value={shape} onChange={setShape} />
            <Text style={s.label}>colour</Text>
            <View style={s.chipRow}>
              {[...new Set([color, ...SWATCHES])].map((c) => (
                <Pressable key={c} onPress={() => setColor(c)} style={[s.swatch, { backgroundColor: c }, c === color && s.swatchOn]} />
              ))}
            </View>
            {pattern !== 'solid' && pattern !== 'lace' && (
              <>
                <Text style={s.label}>second colour</Text>
                <View style={s.chipRow}>
                  {[...new Set([accent ?? '#FFFFFF', ...SWATCHES])].map((c) => (
                    <Pressable key={c} onPress={() => setAccent(c)} style={[s.swatch, { backgroundColor: c }, c === (accent ?? '#FFFFFF') && s.swatchOn]} />
                  ))}
                </View>
              </>
            )}
            <Text style={s.label}>pattern</Text>
            <Chips items={PATTERNS} value={pattern} onChange={setPattern} />
            <Text style={s.label}>vibes (powers the aura button)</Text>
            <Chips items={VIBES} value={vibes} onChange={(v) => setVibes((cur) => (cur.includes(v) ? cur.filter((x) => x !== v) : [...cur, v]))} />

            <View style={[s.chipRow, { marginTop: 18, justifyContent: 'flex-end' }]}>
              <Pressable onPress={() => { reset(); onClose(); }} style={s.ghostBtn}><Text style={s.ghostText}>cancel</Text></Pressable>
              <Pressable
                onPress={() => { onSave({ ...draft, id: `u${Date.now()}`, name: name || 'New piece' }); reset(); onClose(); }}
                style={s.saveBtn}>
                <Text style={s.saveText}>add to closet</Text>
              </Pressable>
            </View>
          </ScrollView>
    </View>
  );
}

const s = StyleSheet.create({
  sheet: { flex: 1, backgroundColor: colors.cream },
  title: { fontFamily: serif, fontSize: 24, color: colors.ink, textAlign: 'center', marginBottom: 12, fontStyle: 'italic' },
  previewRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 12 },
  photoBox: { width: 130, height: 130, borderRadius: 20, backgroundColor: '#fff', borderWidth: 2, borderColor: colors.blush, borderStyle: 'dashed', alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  photo: { width: 126, height: 126 },
  photoHint: { color: colors.inkSoft, textAlign: 'center' },
  arrow: { fontSize: 22, color: colors.rose },
  guess: { color: colors.roseDeep, fontSize: 14, textAlign: 'center', marginTop: 10, fontStyle: 'italic' },
  small: { color: colors.inkSoft, fontSize: 12, textAlign: 'center', marginTop: 10 },
  label: { color: colors.ink, fontFamily: serif, fontSize: 14, marginTop: 14, marginBottom: 6 },
  input: { borderWidth: 1.5, borderColor: colors.blush, borderRadius: 14, padding: 10, backgroundColor: '#fff', color: colors.ink },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 999, backgroundColor: '#fff', borderWidth: 1.5, borderColor: colors.blush },
  chipOn: { backgroundColor: colors.rose, borderColor: colors.roseDeep },
  chipText: { color: colors.ink, fontSize: 13 },
  chipTextOn: { color: '#fff', fontWeight: '600' },
  swatch: { width: 28, height: 28, borderRadius: 14, borderWidth: 1.5, borderColor: '#E9D5DA' },
  swatchOn: { borderWidth: 3, borderColor: colors.roseDeep },
  ghostBtn: { paddingHorizontal: 16, paddingVertical: 10 },
  ghostText: { color: colors.inkSoft },
  saveBtn: { backgroundColor: colors.roseDeep, paddingHorizontal: 20, paddingVertical: 10, borderRadius: 999 },
  saveText: { color: '#fff', fontWeight: '700' },
});
